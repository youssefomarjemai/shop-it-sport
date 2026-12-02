
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const requireAuth = async (req, res, next) => {
    try {
        const header = req.headers.authorization;

        if (!header || !header.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Authentification requise',
            });
        }

        const token = header.slice(7);
        const secret = process.env.JWT_SECRET;

        if (!secret || secret.length < 32) {
            return res.status(500).json({
                message: 'Configuration JWT invalide',
            });
        }

        const payload = jwt.verify(token, secret);
        const user = await User.findById(payload.userId).select('-password');

        if (!user) {
            return res.status(401).json({
                message: 'Utilisateur introuvable',
            });
        }

        req.user = user;
        next();
    } catch {
        return res.status(401).json({
            message: 'Session invalide ou expirée',
        });
    }
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            message: 'Accès réservé à l’administrateur',
        });
    }

    next();
};

module.exports = { requireAuth, requireAdmin };
