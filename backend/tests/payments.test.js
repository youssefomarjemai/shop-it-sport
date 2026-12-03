
jest.mock('../src/config/stripe', () => ({
    paymentIntents: {
        create: jest.fn(),
        retrieve: jest.fn(),
        update: jest.fn(),
    },
    webhooks: {
        constructEvent: jest.fn(),
    },
}));

process.env.JWT_SECRET = 'test-secret-shopit-sport-0123456789-abcdef';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const stripe = require('../src/config/stripe');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');
const Order = require('../src/models/Order');
const User = require('../src/models/User');
const db = require('./helpers/db');

const SESSION = 'jest-pay-session';
const OTHER_SESSION = 'jest-other-session';
const PI_ID = 'pi_test_123';

let ballon;
let centime;
let testUser;
let otherUser;
let authToken;
let otherAuthToken;

const createToken = (user) =>
    jwt.sign(
        { userId: user._id.toString() },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    );

const addItem = (product, quantity) =>
    request(app)
        .post('/api/cart/items')
        .set('x-session-id', SESSION)
        .send({
            productId: product._id.toString(),
            quantity,
        });

const createIntent = () =>
    request(app)
        .post('/api/payments/create-intent')
        .set('Authorization', `Bearer ${authToken}`)
        .set('x-session-id', SESSION);

const getOrder = (id, token = authToken, session = SESSION) =>
    request(app)
        .get(`/api/payments/orders/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .set('x-session-id', session);

// Simule un webhook dont la signature est valide
const sendWebhook = (event) => {
    stripe.webhooks.constructEvent.mockReturnValue(event);

    return request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', 'test-signature')
        .send('{}');
};

const intentEvent = (type, id = PI_ID, paymentIntentFields = {}) => ({
    type,
    data: {
        object: {
            id,
            amount: 5998,
            amount_received: 5998,
            currency: 'eur',
            ...paymentIntentFields,
        },
    },
});

const makeOrder = (overrides = {}) =>
    Order.create({
        user: testUser._id,
        customerEmail: testUser.email,
        sessionId: SESSION,
        items: [
            {
                product: ballon._id,
                name: ballon.name,
                price: ballon.price,
                quantity: 2,
            },
        ],
        totalAmount: 59.98,
        status: 'pending',
        stripePaymentIntentId: PI_ID,
        ...overrides,
    });

beforeAll(async () => {
    await db.connect();

    await Product.deleteMany({});
    await Cart.deleteMany({});
    await Order.deleteMany({});
    await User.deleteMany({
        email: {
            $in: [
                'test-payment@shopit.test',
                'other-payment@shopit.test',
            ],
        },
    });

    testUser = await User.create({
        name: 'Test User',
        email: 'test-payment@shopit.test',
        password: 'TestPassword123',
    });

    otherUser = await User.create({
        name: 'Other User',
        email: 'other-payment@shopit.test',
        password: 'OtherPassword123',
    });

    authToken = createToken(testUser);
    otherAuthToken = createToken(otherUser);

    [ballon, centime] = await Product.insertMany([
        {
            name: 'Ballon de football',
            description: 'Ballon taille 5',
            price: 29.99,
            category: 'football',
            stock: 10,
        },
        {
            name: 'Article à 10 centimes',
            description: 'Test du montant minimum',
            price: 0.1,
            category: 'accessoires',
            stock: 10,
        },
    ]);

    jest.spyOn(console, 'log').mockImplementation(() => { });
    jest.spyOn(console, 'warn').mockImplementation(() => { });
});

beforeEach(async () => {
    stripe.paymentIntents.create.mockReset();
    stripe.paymentIntents.retrieve.mockReset();
    stripe.paymentIntents.update.mockReset();
    stripe.webhooks.constructEvent.mockReset();

    await Cart.deleteMany({});
    await Order.deleteMany({});
    await Product.updateMany({}, { stock: 10 });
});

afterAll(async () => {
    jest.restoreAllMocks();

    await Product.deleteMany({});
    await Cart.deleteMany({});
    await Order.deleteMany({});

    if (testUser?._id && otherUser?._id) {
        await User.deleteMany({
            _id: {
                $in: [testUser._id, otherUser._id],
            },
        });
    }

    await db.disconnect();
});

describe('POST /api/payments/create-intent', () => {
    it('exige une authentification (401)', async () => {
        const res = await request(app)
            .post('/api/payments/create-intent')
            .set('x-session-id', SESSION);

        expect(res.status).toBe(401);
    });

    it('exige l’en-tête x-session-id (400)', async () => {
        const res = await request(app)
            .post('/api/payments/create-intent')
            .set('Authorization', `Bearer ${authToken}`);

        expect(res.status).toBe(400);
    });

    it('refuse un panier vide (400)', async () => {
        const res = await createIntent();

        expect(res.status).toBe(400);
        expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    it('refuse si le stock est devenu insuffisant (409)', async () => {
        await addItem(ballon, 5);

        await Product.updateOne(
            { _id: ballon._id },
            { stock: 3 }
        );

        const res = await createIntent();

        expect(res.status).toBe(409);
        expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    it('refuse un montant inférieur à 0,50 € (400)', async () => {
        await addItem(centime, 3);

        const res = await createIntent();

        expect(res.status).toBe(400);
        expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    it('crée le paiement et la commande en attente, montant calculé côté serveur', async () => {
        stripe.paymentIntents.create.mockResolvedValue({
            id: PI_ID,
            client_secret: `${PI_ID}_secret_abc`,
        });

        await addItem(ballon, 2);

        const res = await createIntent();

        expect(res.status).toBe(201);
        expect(res.body.clientSecret).toBe(`${PI_ID}_secret_abc`);
        expect(res.body.amount).toBe(59.98);
        expect(res.body.currency).toBe('eur');

        expect(stripe.paymentIntents.create).toHaveBeenCalledWith(
            expect.objectContaining({
                amount: 5998,
                currency: 'eur',
            })
        );

        const params = stripe.paymentIntents.create.mock.calls[0][0];

        expect(params.metadata.orderId).toBe(res.body.orderId);

        const order = await Order.findById(res.body.orderId);

        expect(order.status).toBe('pending');
        expect(order.stripePaymentIntentId).toBe(PI_ID);
        expect(order.items[0].name).toBe('Ballon de football');
        expect(order.items[0].quantity).toBe(2);
        expect(order.user.toString()).toBe(testUser._id.toString());
        expect(order.customerEmail).toBe(testUser.email);
    });

    it('réutilise la commande en attente et met à jour le montant', async () => {
        stripe.paymentIntents.create.mockResolvedValue({
            id: PI_ID,
            client_secret: `${PI_ID}_secret_abc`,
        });

        stripe.paymentIntents.retrieve.mockResolvedValue({
            id: PI_ID,
            status: 'requires_payment_method',
        });

        stripe.paymentIntents.update.mockResolvedValue({
            id: PI_ID,
            client_secret: `${PI_ID}_secret_abc`,
        });

        await addItem(ballon, 2);

        const first = await createIntent();

        await addItem(ballon, 1);

        const second = await createIntent();

        expect(second.status).toBe(201);
        expect(second.body.orderId).toBe(first.body.orderId);

        expect(stripe.paymentIntents.update).toHaveBeenCalledWith(
            PI_ID,
            { amount: 8997 }
        );

        expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(1);
        expect(await Order.countDocuments()).toBe(1);

        const order = await Order.findById(first.body.orderId);

        expect(order.totalAmount).toBe(89.97);
    });

    it('crée une nouvelle commande si le paiement précédent est déjà engagé', async () => {
        stripe.paymentIntents.create
            .mockResolvedValueOnce({
                id: PI_ID,
                client_secret: `${PI_ID}_secret_abc`,
            })
            .mockResolvedValueOnce({
                id: 'pi_test_456',
                client_secret: 'pi_test_456_secret_def',
            });

        stripe.paymentIntents.retrieve.mockResolvedValue({
            id: PI_ID,
            status: 'processing',
        });

        await addItem(ballon, 2);

        const first = await createIntent();
        const second = await createIntent();

        expect(second.status).toBe(201);
        expect(second.body.orderId).not.toBe(first.body.orderId);
        expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(2);
    });
});

describe('GET /api/payments/orders/:id', () => {
    it('exige une authentification (401)', async () => {
        const res = await request(app)
            .get('/api/payments/orders/64b7f0c2a1b2c3d4e5f60718')
            .set('x-session-id', SESSION);

        expect(res.status).toBe(401);
    });

    it('refuse un identifiant invalide (400)', async () => {
        const res = await getOrder('abc');

        expect(res.status).toBe(400);
    });

    it('renvoie 404 pour une commande inexistante', async () => {
        const res = await getOrder('64b7f0c2a1b2c3d4e5f60718');

        expect(res.status).toBe(404);
    });

    it('renvoie 404 pour la commande d’un autre utilisateur', async () => {
        const order = await makeOrder();

        const res = await getOrder(
            order._id,
            otherAuthToken,
            OTHER_SESSION
        );

        expect(res.status).toBe(404);
    });

    it('renvoie la commande de son propriétaire', async () => {
        const order = await makeOrder();

        const res = await getOrder(order._id);

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('pending');
        expect(res.body.totalAmount).toBe(59.98);
        expect(res.body.items).toHaveLength(1);
    });
});

describe('POST /api/payments/webhook', () => {
    it('refuse une signature invalide (400)', async () => {
        stripe.webhooks.constructEvent.mockImplementation(() => {
            throw new Error('signature invalide');
        });

        const res = await request(app)
            .post('/api/payments/webhook')
            .set('Content-Type', 'application/json')
            .set('stripe-signature', 'falsifiee')
            .send('{}');

        expect(res.status).toBe(400);
    });

    it('paiement réussi : commande payée, stock décrémenté, panier vidé', async () => {
        const order = await makeOrder();

        await addItem(ballon, 2);

        const res = await sendWebhook(
            intentEvent('payment_intent.succeeded')
        );

        expect(res.status).toBe(200);
        expect(res.body.received).toBe(true);
        expect((await Order.findById(order._id)).status).toBe('paid');
        expect((await Product.findById(ballon._id)).stock).toBe(8);
        expect(await Cart.findOne({ sessionId: SESSION })).toBeNull();
    });

    it('retrouve la commande par metadata.orderId si le PaymentIntent ID n’est pas enregistré', async () => {
        const order = await makeOrder({ stripePaymentIntentId: undefined });
        await addItem(ballon, 2);

        const res = await sendWebhook(
            intentEvent('payment_intent.succeeded', PI_ID, {
                metadata: { orderId: order._id.toString() },
            })
        );

        expect(res.status).toBe(200);
        const paidOrder = await Order.findById(order._id);
        expect(paidOrder.status).toBe('paid');
        expect(paidOrder.stripePaymentIntentId).toBe(PI_ID);
    });

    it('refuse un montant ou une devise incohérents et conserve la commande en attente', async () => {
        const order = await makeOrder();

        const amountResponse = await sendWebhook(
            intentEvent('payment_intent.succeeded', PI_ID, { amount_received: 5997 })
        );
        expect(amountResponse.status).toBe(500);
        expect((await Order.findById(order._id)).status).toBe('pending');

        const currencyResponse = await sendWebhook(
            intentEvent('payment_intent.succeeded', PI_ID, { currency: 'usd' })
        );
        expect(currencyResponse.status).toBe(500);
        expect((await Order.findById(order._id)).status).toBe('pending');
    });

    it('est idempotent : le même événement rejoué ne décrémente le stock qu’une fois', async () => {
        await makeOrder();

        await sendWebhook(
            intentEvent('payment_intent.succeeded')
        );

        const second = await sendWebhook(
            intentEvent('payment_intent.succeeded')
        );

        expect(second.status).toBe(200);
        expect((await Product.findById(ballon._id)).stock).toBe(8);
    });

    it('paiement refusé : commande failed, stock inchangé', async () => {
        const order = await makeOrder();

        const res = await sendWebhook(
            intentEvent('payment_intent.payment_failed')
        );

        expect(res.status).toBe(200);
        expect((await Order.findById(order._id)).status).toBe('failed');
        expect((await Product.findById(ballon._id)).stock).toBe(10);
    });

    it('un refus tardif ne remet pas en cause une commande déjà payée', async () => {
        const order = await makeOrder({ status: 'paid' });

        await sendWebhook(
            intentEvent('payment_intent.payment_failed')
        );

        expect((await Order.findById(order._id)).status).toBe('paid');
    });

    it('ignore les événements inconnus (200)', async () => {
        const res = await sendWebhook({
            type: 'charge.refunded',
            data: { object: { id: PI_ID } },
        });

        expect(res.status).toBe(200);
    });

    it('répond 500 pour une commande introuvable afin que Stripe retente', async () => {
        const res = await sendWebhook(
            intentEvent('payment_intent.succeeded', 'pi_inconnu')
        );

        expect(res.status).toBe(500);
        expect((await Product.findById(ballon._id)).stock).toBe(10);
    });
});
