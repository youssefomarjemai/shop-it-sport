const mongoose = require('mongoose');

const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

const cartItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: [true, 'Le produit est obligatoire'],
        },
        quantity: {
            type: Number,
            required: [true, 'La quantité est obligatoire'],
            min: [1, 'La quantité minimale est 1'],
            validate: {
                validator: Number.isInteger,
                message: 'La quantité doit être un nombre entier',
            },
        },
    },
    { _id: false }
);

const cartSchema = new mongoose.Schema(
    {
        // Identifiant anonyme généré côté frontend (stocké dans le navigateur)
        sessionId: {
            type: String,
            required: [true, 'Le sessionId est obligatoire'],
            unique: true,
            trim: true,
        },
        // Optionnel : sera renseigné avec l'authentification JWT (bonus)
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
        items: {
            type: [cartItemSchema],
            default: [],
        },
        // Index TTL : MongoDB supprime le panier une fois cette date dépassée
        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + CART_TTL_MS),
            index: { expires: 0 },
        },
    },
    { timestamps: true }
);

// À chaque modification, l'expiration est repoussée
cartSchema.pre('save', function () {
    this.expiresAt = new Date(Date.now() + CART_TTL_MS);
});

module.exports = mongoose.model('Cart', cartSchema);