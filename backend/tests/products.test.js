const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const db = require('./helpers/db');

const sample = [
    { name: 'Ballon de football', description: 'Ballon taille 5', price: 29.99, category: 'football', stock: 10 },
    { name: "Maillot d'entraînement", description: 'Maillot respirant', price: 24.5, category: 'football', stock: 5 },
    { name: 'Corde à sauter', description: 'Corde lestée', price: 14.99, category: 'fitness', stock: 0 },
];

let created;

beforeAll(async () => {
    await db.connect();
    await Product.deleteMany({});
    created = await Product.insertMany(sample);
});

afterAll(async () => {
    await Product.deleteMany({});
    await db.disconnect();
});

describe('GET /api/health', () => {
    it('renvoie le statut ok', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('ok');
    });
});

describe('GET /api/products', () => {
    it('renvoie la liste paginée', async () => {
        const res = await request(app).get('/api/products');
        expect(res.status).toBe(200);
        expect(res.body.total).toBe(3);
        expect(res.body.data).toHaveLength(3);
        expect(res.body.totalPages).toBe(1);
    });

    it('filtre par catégorie', async () => {
        const res = await request(app).get('/api/products?category=football');
        expect(res.body.total).toBe(2);
        expect(res.body.data.every((p) => p.category === 'football')).toBe(true);
    });

    it('recherche par nom sans tenir compte de la casse', async () => {
        const res = await request(app).get('/api/products?search=BALLON');
        expect(res.body.total).toBe(1);
        expect(res.body.data[0].name).toBe('Ballon de football');
    });

    it('pagine les résultats', async () => {
        const res = await request(app).get('/api/products?limit=2&page=2');
        expect(res.body.data).toHaveLength(1);
        expect(res.body.totalPages).toBe(2);
    });
});

describe('GET /api/products/:id', () => {
    it('renvoie le détail d’un produit', async () => {
        const res = await request(app).get(`/api/products/${created[0]._id}`);
        expect(res.status).toBe(200);
        expect(res.body.name).toBe('Ballon de football');
    });

    it('renvoie 400 pour un identifiant invalide', async () => {
        const res = await request(app).get('/api/products/abc');
        expect(res.status).toBe(400);
    });

    it('renvoie 404 pour un produit inexistant', async () => {
        const res = await request(app).get('/api/products/64b7f0c2a1b2c3d4e5f60718');
        expect(res.status).toBe(404);
    });
});

describe('Routes inconnues', () => {
    it('renvoie 404', async () => {
        const res = await request(app).get('/api/inconnue');
        expect(res.status).toBe(404);
    });
});