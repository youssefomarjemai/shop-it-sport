const Cart = require('../models/Cart');
const Order = require('../models/Order');
const stripe = require('../config/stripe');

const CURRENCY = 'eur';
const MIN_AMOUNT_CENTS = 50; // minimum accepté par Stripe : 0,50 EUR

// POST /api/payments/create-intent
const createPaymentIntent = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({ sessionId: req.sessionId }).populate('items.product');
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
        let order = await Order.findOne({ sessionId: req.sessionId, status: 'pending' });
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

module.exports = { createPaymentIntent };