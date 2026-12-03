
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
                message: err.field === 'imageFile'
                    ? 'L’image ne doit pas dépasser 5 Mo.'
                    : 'Le modèle 3D ne doit pas dépasser 45 Mo.',
            });
        }

        return res.status(400).json({
            message: 'Erreur lors du téléversement des fichiers produit.',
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

    const statusCode = err.status || err.statusCode || 500;

    if (statusCode >= 500) {
        console.error('Erreur interne API', {
            method: req.method,
            path: req.path,
            name: err.name,
            code: err.code,
        });

        return res.status(statusCode).json({
            message: 'Erreur serveur',
        });
    }

    return res.status(statusCode).json({
        message: err.message || 'Erreur de requête',
    });
};

module.exports = { notFound, errorHandler };
