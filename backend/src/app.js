
const path = require('node:path');
const express = require('express');
const cors = require('cors');

const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const authRoutes = require('./routes/authRoutes');

const { handleWebhook } = require('./controllers/paymentController');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:8080',
    'https://shop-it-sport-deploy.vercel.app',
];
const sportRoutes = require('./routes/sportRoutes');
app.use(cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'x-session-id',
    ],
    optionsSuccessStatus: 204,
}));
app.use('/api/sports', sportRoutes);
// Stripe webhook : le corps brut est obligatoire
app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    handleWebhook
);

// Middleware JSON
app.use(express.json({ limit: '20kb' }));

// Fichiers 3D téléversés
app.use(
    '/uploads',
    express.static(path.resolve(__dirname, '../uploads'), {
        dotfiles: 'deny',
        index: false,
        setHeaders: (res, filePath) => {
            res.setHeader('X-Content-Type-Options', 'nosniff');

            if (filePath.endsWith('.glb')) {
                res.setHeader('Content-Type', 'model/gltf-binary');
            }
        },
    })
);

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/payments', paymentRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
