const Stripe = require('stripe');

// La clé est lue dans backend/.env (chargé par server.js avant ce module)
module.exports = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_missing');