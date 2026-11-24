const mongoose = require('mongoose');

const CATEGORIES = [
    'ordinateurs',
    'composants',
    'peripheriques',
    'reseau',
    'stockage',
    'accessoires',
];

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Le nom du produit est obligatoire'],
            trim: true,
            minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
            maxlength: [120, 'Le nom ne doit pas dépasser 120 caractères'],
        },
        description: {
            type: String,
            required: [true, 'La description est obligatoire'],
            trim: true,
            maxlength: [2000, 'La description ne doit pas dépasser 2000 caractères'],
        },
        price: {
            type: Number,
            required: [true, 'Le prix est obligatoire'],
            min: [0, 'Le prix ne peut pas être négatif'],
        },
        category: {
            type: String,
            required: [true, 'La catégorie est obligatoire'],
            enum: {
                values: CATEGORIES,
                message: 'Catégorie invalide : {VALUE}',
            },
            index: true,
        },
        stock: {
            type: Number,
            default: 0,
            min: [0, 'Le stock ne peut pas être négatif'],
            validate: {
                validator: Number.isInteger,
                message: 'Le stock doit être un nombre entier',
            },
        },
        image: {
            type: String,
            default: '',
            trim: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
module.exports.CATEGORIES = CATEGORIES;