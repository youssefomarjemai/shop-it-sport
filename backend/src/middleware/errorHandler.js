
const multer = require('multer');

const notFound = (req, res) => {
    res.status(404).json({
        message: `Route introuvable : ${req.method} ${req.originalUrl}`,
    });
};

const errorHandler = (err, req, res, next) => {
    // Erreurs Multer
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                message: 'Le modèle 3D ne doit pas dépasser 30 Mo.',
            });
        }

        return res.status(400).json({
            message: 'Erreur lors du téléversement du modèle 3D.',
        });
    }

    // Erreurs de format du fichier
    if (err.status === 400) {
        return res.status(400).json({ message: err.message });
    }

    // Erreurs de validation Mongoose
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({
            message: 'Données invalides',
            errors,
        });
    }

    // Identifiant MongoDB mal formé
    if (err.name === 'CastError') {
        return res.status(400).json({
            message: 'Identifiant invalide',
        });
    }

    // Doublon sur un champ unique
    if (err.code === 11000) {
        return res.status(409).json({
            message: 'Cette valeur existe déjà',
        });
    }

    console.error(err);

    return res.status(err.status || 500).json({
        message: err.message || 'Erreur serveur',
    });
};

module.exports = { notFound, errorHandler };
