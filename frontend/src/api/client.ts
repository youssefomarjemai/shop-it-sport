import axios from 'axios';
import { getSessionId } from '../lib/session';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});

// Chaque requête porte l'identifiant de session du panier
api.interceptors.request.use((config) => {
    config.headers.set('x-session-id', getSessionId());
    return config;
});

// Message lisible pour l'utilisateur, quelle que soit l'erreur
export function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message ?? 'Le serveur est injoignable';
    }
    return error instanceof Error ? error.message : 'Erreur inconnue';
}

export default api;