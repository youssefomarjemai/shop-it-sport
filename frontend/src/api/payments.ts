
import api from './client';
import type { Order, PaymentIntentResponse } from '../types';

// Créer une intention de paiement Stripe
export const createPaymentIntent = async () =>
    (await api.post<PaymentIntentResponse>('/payments/create-intent')).data;

// Récupérer une commande pour la page de confirmation
export const fetchOrder = async (orderId: string) =>
    (await api.get<Order>(`/payments/orders/${orderId}`)).data;

// Récupérer l'historique des commandes de l'utilisateur connecté
export const fetchMyOrders = async () =>
    (await api.get<{ orders: Order[] }>('/payments/orders')).data.orders;
