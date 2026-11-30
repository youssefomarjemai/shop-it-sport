import type { Product } from '../types';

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