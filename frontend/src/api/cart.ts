import api from './client';
import type { Cart } from '../types';

export const fetchCart = async () => (await api.get<Cart>('/cart')).data;

export const addCartItem = async (productId: string, quantity = 1) =>
    (await api.post<Cart>('/cart/items', { productId, quantity })).data;

export const updateCartItem = async (productId: string, quantity: number) =>
    (await api.patch<Cart>(`/cart/items/${productId}`, { quantity })).data;

export const removeCartItem = async (productId: string) =>
    (await api.delete<Cart>(`/cart/items/${productId}`)).data;

export const clearCart = async () => (await api.delete<Cart>('/cart')).data;