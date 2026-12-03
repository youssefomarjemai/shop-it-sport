const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Format de réponse : calcul en centimes pour éviter les erreurs d'arrondi
const formatCart = (cart) => {
    const items = cart.items
        .filter((item) => item.product) // ignore les produits supprimés du catalogue
        .map((item) => {
            const cents = Math.round(item.product.price * 100) * item.quantity;
            return { product: item.product, quantity: item.quantity, subtotal: cents / 100 };
        });

    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalCents = items.reduce((sum, i) => sum + Math.round(i.subtotal * 100), 0);

    return { sessionId: cart.sessionId, items, totalItems, totalPrice: totalCents / 100 };
};

const parseQuantity = (value, defaultValue) => {
    const quantity = value === undefined ? defaultValue : Number(value);
    return Number.isInteger(quantity) && quantity >= 1 ? quantity : null;
};

const findItem = (cart, productId) =>
    cart.items.find((item) => item.product.toString() === productId);

// GET /api/cart
const getCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ sessionId: req.sessionId }).populate(
            'items.product',
            'name price stock image model3D category description'
        );
        if (!cart) {
            return res.json({ sessionId: req.sessionId, items: [], totalItems: 0, totalPrice: 0 });
        }
        res.json(formatCart(cart));
    } catch (err) {
        next(err);
    }
};

// POST /api/cart/items   { productId, quantity? }
const addItem = async (req, res, next) => {
    try {
        const { productId } = req.body;
        const quantity = parseQuantity(req.body.quantity, 1);

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({ message: 'productId invalide' });
        }
        if (quantity === null) {
            return res.status(400).json({ message: 'La quantité doit être un entier supérieur ou égal à 1' });
        }

        const product = await Product.findById(productId).select('stock');
        if (!product) {
            return res.status(404).json({ message: 'Produit introuvable' });
        }

        let cart = await Cart.findOne({ sessionId: req.sessionId });
        if (!cart) cart = new Cart({ sessionId: req.sessionId });

        const existing = findItem(cart, productId);
        const newQuantity = (existing ? existing.quantity : 0) + quantity;

        if (newQuantity > product.stock) {
            return res
                .status(409)
                .json({ message: `Stock insuffisant (disponible : ${product.stock})` });
        }

        if (existing) {
            existing.quantity = newQuantity;
        } else {
            cart.items.push({ product: product._id, quantity });
        }

        await cart.save();
        await cart.populate(
            'items.product',
            'name price stock image model3D category description'
        );
        res.status(201).json(formatCart(cart));
    } catch (err) {
        next(err);
    }
};

// PATCH /api/cart/items/:productId   { quantity }
const updateItem = async (req, res, next) => {
    try {
        const { productId } = req.params;
        const quantity = parseQuantity(req.body.quantity, undefined);

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({ message: 'productId invalide' });
        }
        if (quantity === null) {
            return res.status(400).json({ message: 'La quantité doit être un entier supérieur ou égal à 1' });
        }

        const cart = await Cart.findOne({ sessionId: req.sessionId });
        const item = cart && findItem(cart, productId);
        if (!item) {
            return res.status(404).json({ message: 'Article absent du panier' });
        }

        const product = await Product.findById(productId).select('stock');
        if (!product) {
            return res.status(404).json({ message: 'Produit introuvable' });
        }
        if (quantity > product.stock) {
            return res
                .status(409)
                .json({ message: `Stock insuffisant (disponible : ${product.stock})` });
        }

        item.quantity = quantity;
        await cart.save();
        await cart.populate(
            'items.product',
            'name price stock image model3D category description'
        );
        res.json(formatCart(cart));
    } catch (err) {
        next(err);
    }
};

// DELETE /api/cart/items/:productId
const removeItem = async (req, res, next) => {
    try {
        const { productId } = req.params;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({ message: 'productId invalide' });
        }

        const cart = await Cart.findOne({ sessionId: req.sessionId });
        if (!cart || !findItem(cart, productId)) {
            return res.status(404).json({ message: 'Article absent du panier' });
        }

        cart.items = cart.items.filter((item) => item.product.toString() !== productId);
        await cart.save();
        await cart.populate(
            'items.product',
            'name price stock image model3D category description'
        );
        res.json(formatCart(cart));
    } catch (err) {
        next(err);
    }
};

// DELETE /api/cart
const clearCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ sessionId: req.sessionId });
        if (cart) {
            cart.items = [];
            await cart.save();
        }
        res.json({ sessionId: req.sessionId, items: [], totalItems: 0, totalPrice: 0 });
    } catch (err) {
        next(err);
    }
};

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };