const express = require('express');
const { requireSession } = require('../middleware/session');
const { createPaymentIntent } = require('../controllers/paymentController');

const router = express.Router();

router.post('/create-intent', requireSession, createPaymentIntent);

module.exports = router;