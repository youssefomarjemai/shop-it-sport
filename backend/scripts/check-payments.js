require('dotenv').config();
const stripe = require('../src/config/stripe');

const BASE = 'http://localhost:5000/api';
const RETURN_URL = 'https://example.com';
let failed = 0;

const check = (label, ok) => {
    if (!ok) failed += 1;
    console.log(`${ok ? 'OK   ' : 'ECHEC'} ${label}`);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const call = async (path, options = {}) => {
    const res = await fetch(`${BASE}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
};

// Attend que le webhook ait mis à jour la commande (15 s maximum)
const waitForStatus = async (orderId, headers, expected) => {
    const end = Date.now() + 15000;
    let status;
    while (Date.now() < end) {
        status = (await call(`/payments/orders/${orderId}`, { headers })).body.status;
        if (status === expected) return status;
        await sleep(500);
    }
    return status;
};

(async () => {
    const run = Date.now(); // sessions uniques : le script peut être relancé à volonté
    const hPaid = { 'x-session-id': `check-paid-${run}` };
    const hFail = { 'x-session-id': `check-fail-${run}` };

    const products = (await call('/products?limit=50')).body.data;
    const product = products.find((p) => p.name.startsWith('Corde'));
    const stockOf = async () => (await call(`/products/${product._id}`)).body.stock;
    const addToCart = (headers, quantity) =>
        call('/cart/items', {
            method: 'POST',
            headers,
            body: JSON.stringify({ productId: product._id, quantity }),
        });
    const createIntent = (headers) => call('/payments/create-intent', { method: 'POST', headers });

    // --- Cas d'erreur ---
    check('Panier vide -> 400', (await createIntent(hPaid)).status === 400);

    const fake = await call('/payments/webhook', {
        method: 'POST',
        headers: { 'stripe-signature': 'signature-falsifiee' },
        body: JSON.stringify({ type: 'payment_intent.succeeded' }),
    });
    check('Webhook à signature invalide -> 400', fake.status === 400);

    // --- Paiement réussi ---
    const stockBefore = await stockOf();
    await addToCart(hPaid, 2);

    const pay = await createIntent(hPaid);
    check('Création du paiement -> 201', pay.status === 201 && Boolean(pay.body.clientSecret));

    const expectedAmount = (Math.round(product.price * 100) * 2) / 100;
    check(`Montant calculé côté serveur : ${expectedAmount}`, pay.body.amount === expectedAmount);

    const again = await createIntent(hPaid);
    check('Appel répété : même commande, pas de doublon', again.body.orderId === pay.body.orderId);

    const piPaid = pay.body.clientSecret.split('_secret_')[0];
    await stripe.paymentIntents.confirm(piPaid, {
        payment_method: 'pm_card_visa',
        return_url: RETURN_URL,
    });

    const paidStatus = await waitForStatus(pay.body.orderId, hPaid, 'paid');
    check('Webhook : commande passée à paid', paidStatus === 'paid');

    await sleep(1000); // laisse le temps au webhook de finir la mise à jour du stock
    check('Stock décrémenté de 2', (await stockOf()) === stockBefore - 2);
    check('Panier vidé après paiement', (await call('/cart', { headers: hPaid })).body.totalItems === 0);

    // --- Paiement refusé ---
    const stockMid = await stockOf();
    await addToCart(hFail, 1);

    const pay2 = await createIntent(hFail);
    const piFail = pay2.body.clientSecret.split('_secret_')[0];
    try {
        await stripe.paymentIntents.confirm(piFail, {
            payment_method: 'pm_card_chargeDeclined',
            return_url: RETURN_URL,
        });
    } catch (err) {
        // le refus de la carte est le comportement attendu
    }

    const failStatus = await waitForStatus(pay2.body.orderId, hFail, 'failed');
    check('Webhook : commande passée à failed', failStatus === 'failed');
    check('Stock inchangé après un refus', (await stockOf()) === stockMid);
    check('Panier conservé après un refus', (await call('/cart', { headers: hFail })).body.totalItems === 1);

    await call('/cart', { method: 'DELETE', headers: hFail }); // nettoyage

    console.log(failed === 0 ? '\nTout est OK' : `\n${failed} test(s) en échec`);
    process.exit(failed === 0 ? 0 : 1);
})().catch((err) => {
    console.error('Erreur pendant le test :', err.message);
    process.exit(1);
});