const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const stripe = require('../config/stripe');

const CURRENCY = 'eur';
const MIN_AMOUNT_CENTS = 50; // minimum accepté par Stripe : 0,50 EUR

// POST /api/payments/create-intent
const createPaymentIntent = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ sessionId: req.sessionId }).populate(
            'items.product',
            'name price stock'
        );
        const lines = cart ? cart.items.filter((line) => line.product) : [];

        if (lines.length === 0) {
            return res.status(400).json({ message: 'Le panier est vide' });
        }

        // Le stock est revérifié au moment du paiement
        for (const line of lines) {
            if (line.quantity > line.product.stock) {
                return res.status(409).json({
                    message: `Stock insuffisant pour « ${line.product.name} » (disponible : ${line.product.stock})`,
                });
            }
        }

        // Copie figée des articles + total calculé en centimes
        const items = lines.map(({ product, quantity }) => ({
            product: product._id,
            name: product.name,
            price: product.price,
            quantity,
        }));
        const amountCents = items.reduce(
            (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
            0
        );

        if (amountCents < MIN_AMOUNT_CENTS) {
            return res.status(400).json({ message: 'Le montant minimum est de 0,50 €' });
        }

        // Réutilise la commande en attente de cette session si son paiement est encore modifiable
        let order = await Order.findOne({
            sessionId: req.sessionId,
            user: req.user._id,
            status: 'pending',
        });
        let intent = null;

        if (order && order.stripePaymentIntentId) {
            const existing = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
            if (existing.status === 'requires_payment_method') {
                intent = await stripe.paymentIntents.update(existing.id, { amount: amountCents });
            } else {
                order = null; // paiement déjà engagé ou terminé : on repart d'une nouvelle commande
            }
        }

        if (intent) {
            order.items = items;
            order.totalAmount = amountCents / 100;
            await order.save();
        } else {
            order = await Order.create({
                sessionId: req.sessionId,
                user: req.user._id,
                customerEmail: req.user.email,
                items,
                totalAmount: amountCents / 100,
                currency: CURRENCY,
                status: 'pending',
            });

            intent = await stripe.paymentIntents.create({
                amount: amountCents,
                currency: CURRENCY,
                automatic_payment_methods: { enabled: true },
                metadata: { orderId: order._id.toString() },
            });

            order.stripePaymentIntentId = intent.id;
            await order.save();
        }

        res.status(201).json({
            clientSecret: intent.client_secret,
            orderId: order._id,
            amount: order.totalAmount,
            currency: order.currency,
        });
    } catch (err) {
        next(err);
    }
};
// GET /api/payments/orders
const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .select('_id status totalAmount currency items createdAt updatedAt')
            .sort({ createdAt: -1 })
            .lean();

        res.json({ orders });
    } catch (err) {
        next(err);
    }
};
// GET /api/payments/orders/:id  (le frontend s'en servira pour la page de confirmation)
const getOrder = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Identifiant invalide' });
        }
        const order = await Order.findOne({
            _id: req.params.id,
            sessionId: req.sessionId,
        }).lean();
        if (!order) {
            return res.status(404).json({ message: 'Commande introuvable' });
        }
        res.json({
            _id: order._id,
            status: order.status,
            totalAmount: order.totalAmount,
            currency: order.currency,
            items: order.items,
            createdAt: order.createdAt,
        });
    } catch (err) {
        next(err);
    }
};

// Paiement réussi : idempotent grâce au filtre status != 'paid'
const markOrderPaid = async (paymentIntent) => {
    const order = await Order.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntent.id, status: { $ne: 'paid' } },
        { status: 'paid' },
        { returnDocument: 'after' }
    );

    if (!order) {
        console.log(`Webhook : commande introuvable ou déjà payée pour ${paymentIntent.id}`);
        return;
    }

    const result = await Product.bulkWrite(
        order.items.map((item) => ({
            updateOne: {
                filter: { _id: item.product, stock: { $gte: item.quantity } },
                update: { $inc: { stock: -item.quantity } },
            },
        }))
    );
    if (result.matchedCount < order.items.length) {
        console.warn(`Webhook : stock insuffisant pour une partie de la commande ${order._id}`);
    }

    await Cart.deleteOne({ sessionId: order.sessionId });
    console.log(`Commande ${order._id} payée`);
};

// Paiement refusé : seule une commande encore en attente passe à "failed"
const markOrderFailed = async (paymentIntent) => {
    const result = await Order.updateOne(
        { stripePaymentIntentId: paymentIntent.id, status: 'pending' },
        { status: 'failed' }
    );
    if (result.modifiedCount > 0) {
        console.log(`Paiement refusé pour ${paymentIntent.id}`);
    }
};

// POST /api/payments/webhook  (reçoit le corps BRUT, voir app.js)
const handleWebhook = async (req, res) => {
    let event;
    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            req.headers['stripe-signature'],
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        return res.status(400).send(`Webhook invalide : ${err.message}`);
    }

    try {
        if (event.type === 'payment_intent.succeeded') {
            await markOrderPaid(event.data.object);
        } else if (event.type === 'payment_intent.payment_failed') {
            await markOrderFailed(event.data.object);
        }
        res.json({ received: true });
    } catch (err) {
        console.error('Erreur webhook :', err);
        res.status(500).json({ message: 'Erreur de traitement' }); // Stripe réessaiera
    }
};

module.exports = { createPaymentIntent, getOrder, getMyOrders, handleWebhook };