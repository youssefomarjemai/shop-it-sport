jest.mock('../src/config/supabase', () => ({
    uploadFile: jest.fn(async (filePath) =>
        `https://shop-test.supabase.co/storage/v1/object/public/shop-it-sport-media/${filePath}`
    ),
    deletePublicFile: jest.fn().mockResolvedValue(undefined),
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const Product = require('../src/models/Product');
const User = require('../src/models/User');
const { uploadFile, deletePublicFile } = require('../src/config/supabase');
const db = require('./helpers/db');

const ADMIN_EMAIL = 'product-upload-admin@shopit.test';
const PRODUCT_NAME = `Product upload test ${Date.now()}`;
const png = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

let adminToken;
const productIds = [];

const createProductRequest = () =>
    request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('name', PRODUCT_NAME)
        .field('description', 'Description produit test')
        .field('price', '12.5')
        .field('category', 'football')
        .field('stock', '4');

beforeAll(async () => {
    await db.connect();
    await User.deleteMany({ email: ADMIN_EMAIL });

    const admin = await User.create({
        name: 'Product Upload Admin',
        email: ADMIN_EMAIL,
        password: 'TestPassword123',
        role: 'admin',
    });

    adminToken = jwt.sign(
        { userId: admin._id.toString() },
        process.env.JWT_SECRET
    );
});

beforeEach(() => {
    uploadFile.mockClear();
    deletePublicFile.mockClear();
});

afterAll(async () => {
    if (productIds.length > 0) {
        await Product.deleteMany({ _id: { $in: productIds } });
    }

    await User.deleteMany({ email: ADMIN_EMAIL });
    await db.disconnect();
});

describe('Product image and model uploads', () => {
    it('uploads an image to Supabase and stores its public URL', async () => {
        const response = await createProductRequest()
            .attach('imageFile', png, {
                filename: 'product.png',
                contentType: 'image/png',
            });

        expect(response.status).toBe(201);
        expect(response.body.product.image).toMatch(
            /\/images\/[a-f0-9-]+\.png$/
        );
        expect(uploadFile).toHaveBeenCalledWith(
            expect.stringMatching(/^images\/[a-f0-9-]+\.png$/),
            png,
            'image/png'
        );

        productIds.push(response.body.product._id);
        const saved = await Product.findById(response.body.product._id);
        expect(saved.image).toBe(response.body.product.image);
    });

    it('keeps GLB upload working alongside an image upload', async () => {
        const glb = Buffer.alloc(12);
        glb.write('glTF', 0, 'ascii');
        glb.writeUInt32LE(2, 4);
        glb.writeUInt32LE(glb.length, 8);

        const response = await createProductRequest()
            .attach('imageFile', png, {
                filename: 'product.png',
                contentType: 'image/png',
            })
            .attach('model3D', glb, {
                filename: 'model.glb',
                contentType: 'model/gltf-binary',
            });

        expect(response.status).toBe(201);
        expect(response.body.product.image).toMatch(/\/images\//);
        expect(response.body.product.model3D).toMatch(/\/models\/.*\.glb$/);
        expect(uploadFile).toHaveBeenCalledTimes(2);

        productIds.push(response.body.product._id);
    });

    it('rejects images larger than 5 MiB before uploading them', async () => {
        const oversizedImage = Buffer.concat([
            png,
            Buffer.alloc(5 * 1024 * 1024),
        ]);
        const response = await createProductRequest()
            .attach('imageFile', oversizedImage, {
                filename: 'product.png',
                contentType: 'image/png',
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toMatch(/5 Mo maximum/);
        expect(uploadFile).not.toHaveBeenCalled();
    });

    it('rejects a file with an unsupported image type', async () => {
        const response = await createProductRequest()
            .attach('imageFile', Buffer.from('not an image'), {
                filename: 'product.gif',
                contentType: 'image/gif',
            });

        expect(response.status).toBe(400);
        expect(uploadFile).not.toHaveBeenCalled();
    });

    it('replaces an image while preserving unrelated product fields', async () => {
        const product = await Product.create({
            name: PRODUCT_NAME,
            description: 'Description initiale',
            price: 18,
            category: 'football',
            stock: 7,
            image: 'https://images.example.test/old.jpg',
        });

        const response = await request(app)
            .put(`/api/products/${product._id}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .field('image', product.image)
            .attach('imageFile', png, {
                filename: 'replacement.png',
                contentType: 'image/png',
            });

        expect(response.status).toBe(200);
        expect(response.body.product.description).toBe('Description initiale');
        expect(response.body.product.stock).toBe(7);
        expect(response.body.product.image).toMatch(/\/images\//);
        expect(deletePublicFile).toHaveBeenCalledWith(
            'https://images.example.test/old.jpg'
        );

        productIds.push(product._id);
    });
});
