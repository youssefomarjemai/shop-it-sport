
const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');

const Product = require('../models/Product');
const Sport = require('../models/Sport');

const {
    uploadFile,
    deletePublicFile,
} = require('../config/supabase');

const LEGACY_CATEGORIES = [
    'football',
    'running',
    'fitness',
    'natation',
    'tennis',
    'accessoires',
];

const isValidCategory = async (category) => {
    if (typeof category !== 'string') return false;

    const normalized = category.trim().toLowerCase();

    if (!normalized) return false;
    if (LEGACY_CATEGORIES.includes(normalized)) return true;

    return Boolean(await Sport.exists({ slug: normalized }));
};

const escapeRegex = (text) =>
    text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidGLB = (buffer) =>
    Buffer.isBuffer(buffer) &&
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'glTF' &&
    buffer.readUInt32LE(4) === 2 &&
    buffer.readUInt32LE(8) === buffer.length;

const saveModel = async (file) => {
    if (!file) return '';

    if (!isValidGLB(file.buffer)) {
        const error = new Error(
            'Le fichier sélectionné n’est pas un modèle GLB valide.'
        );
        error.status = 400;
        throw error;
    }

    const filename = `${randomUUID()}.glb`;

    return uploadFile(
        `models/${filename}`,
        file.buffer,
        'model/gltf-binary'
    );
};

const deleteModelFile = async (modelUrl) => {
    try {
        await deletePublicFile(modelUrl);
    } catch (error) {
        console.error(
            'Erreur suppression modèle Supabase :',
            error.message
        );
    }
};

const getProducts = async (req, res, next) => {
    try {
        const { category, search } = req.query;

        const page = Math.max(
            parseInt(req.query.page, 10) || 1,
            1
        );

        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 12, 1),
            50
        );

        const filter = {};

        if (category) filter.category = category;

        if (search) {
            filter.name = {
                $regex: escapeRegex(search),
                $options: 'i',
            };
        }

        const [data, total] = await Promise.all([
            Product.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Product.countDocuments(filter),
        ]);

        res.json({
            data,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        });
    } catch (err) {
        next(err);
    }
};

const getProductById = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Identifiant invalide',
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Produit introuvable',
            });
        }

        res.json(product);
    } catch (err) {
        next(err);
    }
};

const createProduct = async (req, res, next) => {
    let modelUrl = '';
    let productCreated = false;

    try {
        const {
            name,
            description,
            price,
            category,
            stock,
            image,
        } = req.body;

        if (!(await isValidCategory(category))) {
            return res.status(400).json({
                message: 'Catégorie invalide. Sélectionnez un sport existant.',
            });
        }

        modelUrl = await saveModel(req.file);

        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock: stock ?? 0,
            image: image ?? '',
            model3D: modelUrl,
        });

        productCreated = true;

        res.status(201).json({
            message: 'Produit créé avec succès',
            product,
        });
    } catch (err) {
        if (modelUrl && !productCreated) {
            await deleteModelFile(modelUrl);
        }

        if (
            err.name === 'ValidationError' ||
            err.name === 'CastError' ||
            err.status === 400
        ) {
            return res.status(400).json({
                message: err.message,
            });
        }

        next(err);
    }
};

const updateProduct = async (req, res, next) => {
    let newModelUrl = '';
    let productUpdated = false;

    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Identifiant invalide',
            });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Produit introuvable',
            });
        }

        const oldModelUrl = product.model3D;

        const allowedFields = [
            'name',
            'description',
            'price',
            'category',
            'stock',
            'image',
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (
            updates.category !== undefined &&
            !(await isValidCategory(updates.category))
        ) {
            return res.status(400).json({
                message: 'Catégorie invalide. Sélectionnez un sport existant.',
            });
        }

        if (req.file) {
            newModelUrl = await saveModel(req.file);
            updates.model3D = newModelUrl;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: 'Aucune modification fournie',
            });
        }

        Object.assign(product, updates);
        await product.save();

        productUpdated = true;

        if (
            newModelUrl &&
            oldModelUrl &&
            oldModelUrl !== newModelUrl
        ) {
            await deleteModelFile(oldModelUrl);
        }

        res.json({
            message: 'Produit modifié avec succès',
            product,
        });
    } catch (err) {
        if (newModelUrl && !productUpdated) {
            await deleteModelFile(newModelUrl);
        }

        if (
            err.name === 'ValidationError' ||
            err.name === 'CastError' ||
            err.status === 400
        ) {
            return res.status(400).json({
                message: err.message,
            });
        }

        next(err);
    }
};

const deleteProduct = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Identifiant invalide',
            });
        }

        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: 'Produit introuvable',
            });
        }

        await deleteModelFile(product.model3D);

        res.json({
            message: 'Produit supprimé avec succès',
        });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
};
