const mongoose = require('mongoose');
const Product = require('../models/Product');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/products?category=&search=&page=&limit=
const getProducts = async (req, res, next) => {
    try {
        const { category, search } = req.query;
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

        const filter = {};
        if (category) filter.category = category;
        if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };

        const [data, total] = await Promise.all([
            Product.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Product.countDocuments(filter),
        ]);

        res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (err) {
        next(err);
    }
};

// GET /api/products/:id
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

module.exports = { getProducts, getProductById };