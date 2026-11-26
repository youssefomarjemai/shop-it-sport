require('dotenv').config();
const Stripe = require('stripe');

const key = process.env.STRIPE_SECRET_KEY;

if (!key || !key.startsWith('sk_test_')) {
    console.error('STRIPE_SECRET_KEY absente ou invalide (elle doit commencer par sk_test_)');
    process.exit(1);
}

const stripe = new Stripe(key);

(async () => {
    const intent = await stripe.paymentIntents.create({
        amount: 1000, // montant en centimes : 10,00 EUR
        currency: 'eur',
        automatic_payment_methods: { enabled: true },
    });
    console.log(`Stripe OK : PaymentIntent ${intent.id} créé (statut : ${intent.status})`);

    await stripe.paymentIntents.cancel(intent.id);
    console.log('PaymentIntent annulé : test terminé');
})().catch((err) => {
    console.error('Échec Stripe :', err.message);
    process.exit(1);
});