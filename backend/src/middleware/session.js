const requireSession = (req, res, next) => {
    const sessionId = req.header('x-session-id');
    if (!sessionId || sessionId.trim().length < 8 || sessionId.length > 100) {
        return res.status(400).json({ message: 'En-tête x-session-id manquant ou invalide' });
    }
    req.sessionId = sessionId.trim();
    next();
};

module.exports = { requireSession };