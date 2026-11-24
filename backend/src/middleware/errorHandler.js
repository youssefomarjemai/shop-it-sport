const notFound = (req, res) => {
    res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    // Erreurs de validation Mongoose
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ message: 'Données invalides', errors });
    }
    // Identifiant MongoDB mal formé
    if (err.name === 'CastError') {
        return res.status(400).json({ message: 'Identifiant invalide' });
    }
    // Doublon sur un champ unique
    if (err.code === 11000) {
        return res.status(409).json({ message: 'Cette valeur existe déjà' });
    }

    console.error(err);
    res.status(err.status || 500).json({ message: err.message || 'Erreur serveur' });
};

module.exports = { notFound, errorHandler };