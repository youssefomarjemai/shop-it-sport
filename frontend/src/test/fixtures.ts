import { AxiosError, type AxiosResponse } from 'axios';
import type { Cart, Order, Product } from '../types';

export const makeProduct = (overrides: Partial<Product> = {}): Product => ({
    _id: '64b7f0c2a1b2c3d4e5f60001',
    name: 'Ballon de football',
    description: 'Ballon de match taille 5',
    price: 29.99,
    category: 'football',
    stock: 10,
    image: '',
    createdAt: '2026-11-24T09:00:00.000Z',
    updatedAt: '2026-11-24T09:00:00.000Z',
    ...overrides,
});

// Construit un panier cohérent (sous-totaux et total calculés en centimes, comme le serveur)
export const makeCart = (lines: { product: Product; quantity: number }[] = []): Cart => {
    const items = lines.map(({ product, quantity }) => ({
        product,
        quantity,
        subtotal: (Math.round(product.price * 100) * quantity) / 100,
    }));
    return {
        sessionId: 'session-de-test',
        items,
        totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
        totalPrice: items.reduce((sum, item) => sum + Math.round(item.subtotal * 100), 0) / 100,
    };
};

export const makeOrder = (overrides: Partial<Order> = {}): Order => ({
    _id: '6b0bcf65e4da323de78a0c04',
    status: 'paid',
    totalAmount: 59.98,
    currency: 'eur',
    items: [
        { product: '64b7f0c2a1b2c3d4e5f60001', name: 'Ballon de football', price: 29.99, quantity: 2 },
    ],
    createdAt: '2026-11-29T08:15:27.000Z',
    ...overrides,
});

// Erreur renvoyée par l'API (même forme que celle d'axios)
export const makeApiError = (status: number, message: string) =>
    new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
        status,
        data: { message },
    } as AxiosResponse);