
const express = require('express');
const { requireSession } = require('../middleware/session');
const { requireAuth } = require('../middleware/auth');

const {
    createPaymentIntent,
    getOrder,
    getMyOrders,
} = require('../controllers/paymentController');

const router = express.Router();

// Toutes les routes nécessitent une authentification.
router.use(requireAuth);

// Historique des commandes : pas besoin de session panier.
router.get('/orders', getMyOrders);

// Les opérations de paiement nécessitent aussi une session panier.
router.use(requireSession);

router.post('/create-intent', createPaymentIntent);
router.get('/orders/:id', getOrder);

module.exports = router;
