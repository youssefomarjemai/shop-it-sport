import api from './client';
import type { Order, PaymentIntentResponse } from '../types';

export const createPaymentIntent = async () =>
    (await api.post<PaymentIntentResponse>('/payments/create-intent')).data;

export const fetchOrder = async (orderId: string) =>
    (await api.get<Order>(`/payments/orders/${orderId}`)).data;