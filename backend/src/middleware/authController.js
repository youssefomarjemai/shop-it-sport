
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const createToken = (userId) => {
    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error('JWT_SECRET doit contenir au moins 32 caractères');
    }

    return jwt.sign({ userId }, secret, { expiresIn: '1d' });
};

// POST /api/auth/register
const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({ message: 'Tous les champs sont obligatoires' });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2 || cleanName.length > 80) {
            return res.status(400).json({ message: 'Le nom doit contenir entre 2 et 80 caractères' });
        }

        if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
            return res.status(400).json({ message: 'Adresse email invalide' });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({ message: 'Le mot de passe doit contenir entre 8 et 72 caractères' });
        }

        const existingUser = await User.findOne({ email: cleanEmail });

        if (existingUser) {
            return res.status(409).json({ message: 'Cette adresse email est déjà utilisée' });
        }

        // Le rôle n'est jamais accepté depuis le formulaire.
        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password,
            role: 'user',
        });

        const token = createToken(user._id.toString());

        res.status(201).json({
            message: 'Compte créé avec succès',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Cette adresse email est déjà utilisée' });
        }
        next(error);
    }
};

// POST /api/auth/login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'Email et mot de passe obligatoires' });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
        }

        const token = createToken(user._id.toString());

        res.json({
            message: 'Connexion réussie',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/auth/profile
const getProfile = (req, res) => {
    res.json({
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
        },
    });
};

module.exports = { register, login, getProfile };
