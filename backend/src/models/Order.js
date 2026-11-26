const mongoose = require('mongoose');

const ORDER_STATUSES = ['pending', 'paid', 'failed', 'cancelled'];

// Copie figée du produit au moment de la commande :
// si le prix ou le nom change plus tard, la commande reste exacte.
const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
        },
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: {
            type: Number,
            required: true,
            min: [1, 'La quantité minimale est 1'],
        },
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
        sessionId: {
            type: String,
            trim: true,
            index: true,
        },
        customerEmail: {
            type: String,
            trim: true,
            lowercase: true,
        },
        items: {
            type: [orderItemSchema],
            validate: {
                validator: (items) => items.length > 0,
                message: 'Une commande doit contenir au moins un article',
            },
        },
        totalAmount: {
            type: Number,
            required: [true, 'Le montant total est obligatoire'],
            min: [0, 'Le montant ne peut pas être négatif'],
        },
        currency: {
            type: String,
            default: 'eur',
            lowercase: true,
        },
        stripePaymentIntentId: {
            type: String,
            unique: true,
            sparse: true, // plusieurs commandes sans identifiant Stripe autorisées
        },
        status: {
            type: String,
            enum: {
                values: ORDER_STATUSES,
                message: 'Statut invalide : {VALUE}',
            },
            default: 'pending',
            index: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;