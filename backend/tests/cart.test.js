const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');
const db = require('./helpers/db');

const SESSION = 'jest-session-001';
const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

// Raccourcis : chaque requête porte l'en-tête de session
const api = {
    get: (url) => request(app).get(url).set('x-session-id', SESSION),
    post: (url) => request(app).post(url).set('x-session-id', SESSION),
    patch: (url) => request(app).patch(url).set('x-session-id', SESSION),
    remove: (url) => request(app).delete(url).set('x-session-id', SESSION),
};

let ballon;
let corde;
let centime;

const addItem = (product, quantity) =>
    api.post('/api/cart/items').send({ productId: product._id.toString(), quantity });

beforeAll(async () => {
    await db.connect();
    await Product.deleteMany({});
    await Cart.deleteMany({});
    [ballon, corde, centime] = await Product.insertMany([
        { name: 'Ballon de football', description: 'Ballon taille 5', price: 29.99, category: 'football', stock: 10 },
        { name: 'Corde à sauter', description: 'Corde lestée', price: 14.99, category: 'fitness', stock: 0 },
        { name: 'Article à 10 centimes', description: 'Test des arrondis', price: 0.1, category: 'accessoires', stock: 10 },
    ]);
});

beforeEach(async () => {
    await Cart.deleteMany({});
});

afterAll(async () => {
    await Product.deleteMany({});
    await Cart.deleteMany({});
    await db.disconnect();
});

describe('GET /api/cart', () => {
    it('exige l’en-tête x-session-id', async () => {
        const res = await request(app).get('/api/cart');
        expect(res.status).toBe(400);
    });

    it('renvoie un panier vide', async () => {
        const res = await api.get('/api/cart');
        expect(res.status).toBe(200);
        expect(res.body.items).toEqual([]);
        expect(res.body.totalItems).toBe(0);
        expect(res.body.totalPrice).toBe(0);
    });
});

describe('POST /api/cart/items', () => {
    it('ajoute un article et calcule le total', async () => {
        const res = await addItem(ballon, 2);
        expect(res.status).toBe(201);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0].product.name).toBe('Ballon de football');
        expect(res.body.totalItems).toBe(2);
        expect(res.body.totalPrice).toBe(59.98);
    });

    it('prend la quantité 1 par défaut', async () => {
        const res = await api.post('/api/cart/items').send({ productId: ballon._id.toString() });
        expect(res.status).toBe(201);
        expect(res.body.totalItems).toBe(1);
    });

    it('fusionne les quantités d’un même produit', async () => {
        await addItem(ballon, 2);
        const res = await addItem(ballon, 1);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0].quantity).toBe(3);
        expect(res.body.totalPrice).toBe(89.97);
    });

    it('refuse une quantité supérieure au stock (409)', async () => {
        const res = await addItem(ballon, 11);
        expect(res.status).toBe(409);
    });

    it('refuse un cumul qui dépasse le stock (409)', async () => {
        await addItem(ballon, 8);
        const res = await addItem(ballon, 3);
        expect(res.status).toBe(409);
    });

    it('refuse un produit en rupture de stock (409)', async () => {
        const res = await addItem(corde, 1);
        expect(res.status).toBe(409);
    });

    it.each([0, -1, 1.5, 'abc'])('refuse la quantité invalide %p (400)', async (quantity) => {
        const res = await addItem(ballon, quantity);
        expect(res.status).toBe(400);
    });

    it('refuse un productId invalide (400)', async () => {
        const res = await api.post('/api/cart/items').send({ productId: 'abc', quantity: 1 });
        expect(res.status).toBe(400);
    });

    it('renvoie 404 pour un produit inexistant', async () => {
        const res = await api.post('/api/cart/items').send({ productId: UNKNOWN_ID, quantity: 1 });
        expect(res.status).toBe(404);
    });

    it('évite les erreurs d’arrondi des décimaux (3 x 0,10 = 0,30)', async () => {
        const res = await addItem(centime, 3);
        expect(res.body.totalPrice).toBe(0.3);
    });

    it('persiste le panier avec une date d’expiration future', async () => {
        await addItem(ballon, 1);
        const cart = await Cart.findOne({ sessionId: SESSION });
        expect(cart).not.toBeNull();
        expect(cart.expiresAt.getTime()).toBeGreaterThan(Date.now());
    });
});

describe('PATCH /api/cart/items/:productId', () => {
    it('modifie la quantité', async () => {
        await addItem(ballon, 2);
        const res = await api.patch(`/api/cart/items/${ballon._id}`).send({ quantity: 5 });
        expect(res.status).toBe(200);
        expect(res.body.items[0].quantity).toBe(5);
        expect(res.body.totalPrice).toBe(149.95);
    });

    it('refuse une quantité supérieure au stock (409)', async () => {
        await addItem(ballon, 2);
        const res = await api.patch(`/api/cart/items/${ballon._id}`).send({ quantity: 999 });
        expect(res.status).toBe(409);
    });

    it('refuse une quantité invalide (400)', async () => {
        await addItem(ballon, 2);
        const res = await api.patch(`/api/cart/items/${ballon._id}`).send({ quantity: 0 });
        expect(res.status).toBe(400);
    });

    it('renvoie 404 si l’article n’est pas dans le panier', async () => {
        const res = await api.patch(`/api/cart/items/${corde._id}`).send({ quantity: 1 });
        expect(res.status).toBe(404);
    });
});

describe('DELETE /api/cart/items/:productId', () => {
    it('retire un article du panier', async () => {
        await addItem(ballon, 2);
        await addItem(centime, 1);
        const res = await api.remove(`/api/cart/items/${ballon._id}`);
        expect(res.status).toBe(200);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0].product.name).toBe('Article à 10 centimes');
    });

    it('renvoie 404 si l’article est absent', async () => {
        const res = await api.remove(`/api/cart/items/${ballon._id}`);
        expect(res.status).toBe(404);
    });
});

describe('DELETE /api/cart', () => {
    it('vide le panier', async () => {
        await addItem(ballon, 2);
        const res = await api.remove('/api/cart');
        expect(res.status).toBe(200);
        expect(res.body.totalItems).toBe(0);

        const after = await api.get('/api/cart');
        expect(after.body.items).toEqual([]);
    });
});