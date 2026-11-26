const BASE = 'http://localhost:5000/api';
const SESSION = { 'x-session-id': 'check-session-001' };
let failed = 0;

const call = async (path, options = {}) => {
    const res = await fetch(`${BASE}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
};

const check = (label, ok) => {
    if (!ok) failed += 1;
    console.log(`${ok ? 'OK   ' : 'ECHEC'} ${label}`);
};

const addToCart = (productId, quantity) =>
    call('/cart/items', {
        method: 'POST',
        headers: SESSION,
        body: JSON.stringify({ productId, quantity }),
    });

(async () => {
    const health = await call('/health');
    check('Santé du serveur', health.status === 200 && health.body.status === 'ok');

    const all = await call('/products');
    check('Catalogue : 12 produits', all.body.total === 12);

    const football = await call('/products?category=football');
    check('Filtre football : 3 produits', football.body.total === 3);

    const search = await call('/products?search=ballon');
    check("Recherche 'ballon' : 1 produit", search.body.total === 1);

    const ballon = all.body.data.find((p) => p.name.startsWith('Ballon'));
    const gourde = all.body.data.find((p) => p.name.startsWith('Gourde'));

    const detail = await call(`/products/${ballon._id}`);
    check('Détail produit', detail.body.name === ballon.name);

    check('Id invalide -> 400', (await call('/products/abc')).status === 400);
    check('Route inconnue -> 404', (await call('/inconnue')).status === 404);
    check('Panier sans en-tête -> 400', (await call('/cart')).status === 400);

    await call('/cart', { method: 'DELETE', headers: SESSION });
    const added = await addToCart(ballon._id, 2);
    check(
        'Ajout de 2 ballons : total 59.98',
        added.body.totalItems === 2 && added.body.totalPrice === 59.98
    );
    check('Rupture de stock -> 409', (await addToCart(gourde._id, 1)).status === 409);
    check('Quantité 0 -> 400', (await addToCart(ballon._id, 0)).status === 400);

    const cleared = await call('/cart', { method: 'DELETE', headers: SESSION });
    check('Panier vidé', cleared.body.totalItems === 0);

    console.log(failed === 0 ? '\nTout est OK' : `\n${failed} test(s) en échec`);
    process.exit(failed === 0 ? 0 : 1);
})().catch((err) => {
    console.error('Serveur injoignable :', err.message);
    process.exit(1);
});