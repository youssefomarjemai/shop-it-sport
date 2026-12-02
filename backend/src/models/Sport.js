const mongoose = require('mongoose');

const sportSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Le nom du sport est obligatoire'],
            trim: true,
            minlength: 2,
            maxlength: 60,
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        description: {
            type: String,
            required: [true, 'La description est obligatoire'],
            trim: true,
            maxlength: 500,
        },

        videoUrl: {
            type: String,
            required: [true, 'La vidéo est obligatoire'],
            trim: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Sport', sportSchema);