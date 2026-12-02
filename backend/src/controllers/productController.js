
const mongoose = require('mongoose');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const Product = require('../models/Product');
const Sport = require('../models/Sport');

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
const UPLOAD_DIR = path.resolve(__dirname, '../../uploads/models');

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
        const error = new Error('Le fichier sélectionné n’est pas un modèle GLB valide.');
        error.status = 400;
        throw error;
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const filename = `${randomUUID()}.glb`;
    await fs.writeFile(path.join(UPLOAD_DIR, filename), file.buffer, { flag: 'wx' });

    return `/uploads/models/${filename}`;
};

const deleteModelFile = async (modelUrl) => {
    if (!modelUrl || !modelUrl.startsWith('/uploads/models/')) return;

    const filename = path.basename(modelUrl);
    if (!filename.endsWith('.glb')) return;

    await fs.unlink(path.join(UPLOAD_DIR, filename)).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
    });
};

const getProducts = async (req, res, next) => {
    try {
        const { category, search } = req.query;
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

        const filter = {};

        if (category) filter.category = category;
        if (search) {
            filter.name = { $regex: escapeRegex(search), $options: 'i' };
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
            return res.status(400).json({ message: 'Identifiant invalide' });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: 'Produit introuvable' });
        }

        res.json(product);
    } catch (err) {
        next(err);
    }
};

const createProduct = async (req, res, next) => {
    let modelUrl = '';

    try {
        modelUrl = await saveModel(req.file);

        const { name, description, price, category, stock, image } = req.body;
        if (!(await isValidCategory(category))) {
            return res.status(400).json({
                message: 'Catégorie invalide. Sélectionnez un sport existant.',
            });
        }
        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock: stock ?? 0,
            image: image ?? '',
            model3D: modelUrl,
        });

        res.status(201).json({
            message: 'Produit créé avec succès',
            product,
        });
    } catch (err) {
        if (modelUrl) {
            await deleteModelFile(modelUrl).catch(() => { });
        }

        if (err.name === 'ValidationError' || err.name === 'CastError') {
            return res.status(400).json({ message: err.message });
        }

        if (err.status === 400) {
            return res.status(400).json({ message: err.message });
        }

        next(err);
    }
};


const updateProduct = async (req, res, next) => {
    let newModelUrl = '';

    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Identifiant invalide' });
        }

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: 'Produit introuvable' });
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

        if (newModelUrl && oldModelUrl && oldModelUrl !== newModelUrl) {
            await deleteModelFile(oldModelUrl).catch(() => { });
        }

        res.json({
            message: 'Produit modifié avec succès',
            product,
        });
    } catch (err) {
        if (newModelUrl) {
            await deleteModelFile(newModelUrl).catch(() => { });
        }

        if (err.name === 'ValidationError' || err.name === 'CastError') {
            return res.status(400).json({ message: err.message });
        }

        if (err.status === 400) {
            return res.status(400).json({ message: err.message });
        }

        next(err);
    }
};


const deleteProduct = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Identifiant invalide' });
        }

        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({ message: 'Produit introuvable' });
        }

        await deleteModelFile(product.model3D).catch(() => { });

        res.json({ message: 'Produit supprimé avec succès' });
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
