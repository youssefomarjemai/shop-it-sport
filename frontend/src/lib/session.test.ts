import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Recharge le module pour repartir d'un état vierge (repli en mémoire inclus)
const loadGetSessionId = async () => {
    vi.resetModules();
    return (await import('./session')).getSessionId;
};

beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('crypto', { randomUUID: () => 'uuid-de-test-0001' });
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('getSessionId', () => {
    it('génère un identifiant et le conserve dans le navigateur', async () => {
        const getSessionId = await loadGetSessionId();
        expect(getSessionId()).toBe('uuid-de-test-0001');
        expect(localStorage.getItem('sessionId')).toBe('uuid-de-test-0001');
    });

    it('réutilise l’identifiant déjà enregistré', async () => {
        localStorage.setItem('sessionId', 'identifiant-existant');
        const getSessionId = await loadGetSessionId();
        expect(getSessionId()).toBe('identifiant-existant');
    });

    it('garde un identifiant en mémoire si localStorage est interdit', async () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('accès refusé');
        });
        const getSessionId = await loadGetSessionId();
        const first = getSessionId();
        expect(first).toBe('uuid-de-test-0001');
        expect(getSessionId()).toBe(first);
    });
});