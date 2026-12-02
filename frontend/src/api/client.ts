
import axios from 'axios';
import { getSessionId } from '../lib/session';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
    config.headers.set('x-session-id', getSessionId());

    const token = sessionStorage.getItem('shopit_token');

    if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
});

export function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message ?? 'Le serveur est injoignable';
    }

    return error instanceof Error ? error.message : 'Erreur inconnue';
}

export default api;
