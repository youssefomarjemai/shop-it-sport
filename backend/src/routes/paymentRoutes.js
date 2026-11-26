const express = require('express');
const { requireSession } = require('../middleware/session');
const { createPaymentIntent, getOrder } = require('../controllers/paymentController');

const router = express.Router();

router.post('/create-intent', requireSession, createPaymentIntent);
router.get('/orders/:id', requireSession, getOrder);

module.exports = router;