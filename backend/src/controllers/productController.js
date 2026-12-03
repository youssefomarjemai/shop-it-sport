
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
const PRODUCT_FIELDS =
    '_id name description price category stock image model3D createdAt updatedAt';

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

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const isValidImage = (file) => {
    if (!file || !Buffer.isBuffer(file.buffer) || file.size > MAX_IMAGE_SIZE) {
        return false;
    }

    const extension = file.originalname.toLowerCase().match(/\.(jpe?g|png|webp)$/)?.[1];
    if (!extension) return false;

    if (file.mimetype === 'image/jpeg') {
        return (
            ['jpg', 'jpeg'].includes(extension) &&
            file.buffer.length >= 3 &&
            file.buffer[0] === 0xff &&
            file.buffer[1] === 0xd8 &&
            file.buffer[2] === 0xff
        );
    }

    if (file.mimetype === 'image/png') {
        return (
            extension === 'png' &&
            file.buffer.length >= 8 &&
            file.buffer.subarray(0, 8).equals(
                Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
            )
        );
    }

    if (file.mimetype === 'image/webp') {
        return (
            extension === 'webp' &&
            file.buffer.length >= 12 &&
            file.buffer.toString('ascii', 0, 4) === 'RIFF' &&
            file.buffer.toString('ascii', 8, 12) === 'WEBP'
        );
    }

    return false;
};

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

const saveImage = async (file) => {
    if (!file) return '';

    if (!isValidImage(file)) {
        const error = new Error(
            'Image invalide : utilisez JPG, JPEG, PNG ou WEBP de 5 Mo maximum.'
        );
        error.status = 400;
        throw error;
    }

    const extension = file.originalname
        .toLowerCase()
        .match(/\.(jpe?g|png|webp)$/)[1];
    const filename = `${randomUUID()}.${extension}`;

    return uploadFile(
        `images/${filename}`,
        file.buffer,
        file.mimetype
    );
};

const deleteMediaFile = async (mediaUrl, mediaType) => {
    try {
        await deletePublicFile(mediaUrl);
    } catch (error) {
        console.error(
            `Erreur suppression ${mediaType} Supabase :`,
            error.message
        );
    }
};

const getUploadedFile = (req, fieldName) =>
    req.files?.[fieldName]?.[0];

const getProducts = async (req, res, next) => {
    try {
        const { category, search } = req.query;

        if (
            (category !== undefined && typeof category !== 'string') ||
            (search !== undefined && typeof search !== 'string')
        ) {
            return res.status(400).json({
                message: 'Les filtres catégorie et recherche doivent être des chaînes de caractères.',
            });
        }

        if (typeof search === 'string' && search.length > 120) {
            return res.status(400).json({
                message: 'La recherche ne peut pas dépasser 120 caractères.',
            });
        }

        const pageValue =
            typeof req.query.page === 'string'
                ? parseInt(req.query.page, 10)
                : 1;
        const limitValue =
            typeof req.query.limit === 'string'
                ? parseInt(req.query.limit, 10)
                : 12;

        const page = Math.max(
            pageValue || 1,
            1
        );

        const limit = Math.min(
            Math.max(limitValue || 12, 1),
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
                .select(PRODUCT_FIELDS)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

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

        const product = await Product.findById(req.params.id)
            .select(PRODUCT_FIELDS)
            .lean();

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
    let imageUrl = '';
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

        modelUrl = await saveModel(getUploadedFile(req, 'model3D'));
        imageUrl = await saveImage(getUploadedFile(req, 'imageFile'));

        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock: stock ?? 0,
            image: imageUrl || image || '',
            model3D: modelUrl,
        });

        productCreated = true;

        res.status(201).json({
            message: 'Produit créé avec succès',
            product,
        });
    } catch (err) {
        if (imageUrl && !productCreated) {
            await deleteMediaFile(imageUrl, 'image');
        }

        if (modelUrl && !productCreated) {
            await deleteMediaFile(modelUrl, 'modèle');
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
    let newImageUrl = '';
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
        const oldImageUrl = product.image;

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

        if (req.body.image !== undefined) {
            updates.image = req.body.image;
        }

        const modelFile = getUploadedFile(req, 'model3D');
        if (modelFile) {
            newModelUrl = await saveModel(modelFile);
            updates.model3D = newModelUrl;
        }

        const imageFile = getUploadedFile(req, 'imageFile');
        if (imageFile) {
            newImageUrl = await saveImage(imageFile);
            updates.image = newImageUrl;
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
            await deleteMediaFile(oldModelUrl, 'modèle');
        }

        if (
            updates.image !== undefined &&
            oldImageUrl &&
            oldImageUrl !== updates.image
        ) {
            await deleteMediaFile(oldImageUrl, 'image');
        }

        res.json({
            message: 'Produit modifié avec succès',
            product,
        });
    } catch (err) {
        if (newImageUrl && !productUpdated) {
            await deleteMediaFile(newImageUrl, 'image');
        }

        if (newModelUrl && !productUpdated) {
            await deleteMediaFile(newModelUrl, 'modèle');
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

        await Promise.all([
            deleteMediaFile(product.model3D, 'modèle'),
            deleteMediaFile(product.image, 'image'),
        ]);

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
