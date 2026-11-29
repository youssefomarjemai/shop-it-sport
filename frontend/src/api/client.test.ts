import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorMessage } from './client';

const apiError = (status: number, data: unknown) =>
    new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
        status,
        data,
    } as AxiosResponse);

describe('getErrorMessage', () => {
    it('renvoie le message envoyé par l’API', () => {
        const error = apiError(409, { message: 'Stock insuffisant (disponible : 3)' });
        expect(getErrorMessage(error)).toBe('Stock insuffisant (disponible : 3)');
    });

    it('renvoie un message générique quand le serveur est injoignable', () => {
        const error = new AxiosError('Network Error', 'ERR_NETWORK');
        expect(getErrorMessage(error)).toBe('Le serveur est injoignable');
    });

    it('renvoie le message d’une erreur JavaScript ordinaire', () => {
        expect(getErrorMessage(new Error('Oups'))).toBe('Oups');
    });

    it('gère une valeur inconnue', () => {
        expect(getErrorMessage('bizarre')).toBe('Erreur inconnue');
    });
});