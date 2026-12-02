
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const createToken = (userId) => {
    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error('JWT_SECRET doit contenir au moins 32 caractères');
    }

    return jwt.sign({ userId }, secret, { expiresIn: '1d' });
};

const register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Tous les champs sont obligatoires',
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (normalizedName.length < 2 || normalizedName.length > 80) {
            return res.status(400).json({
                message: 'Le nom doit contenir entre 2 et 80 caractères',
            });
        }

        if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Email invalide' });
        }

        if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
            return res.status(400).json({
                message: 'Le mot de passe doit contenir entre 8 et 72 caractères',
            });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: 'Cette adresse email est déjà utilisée',
            });
        }

        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password,
            role: 'user',
        });

        const token = createToken(user._id.toString());

        return res.status(201).json({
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
            return res.status(409).json({
                message: 'Cette adresse email est déjà utilisée',
            });
        }

        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email et mot de passe obligatoires',
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                message: 'Email ou mot de passe incorrect',
            });
        }

        const token = createToken(user._id.toString());

        return res.json({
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
