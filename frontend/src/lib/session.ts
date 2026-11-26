const STORAGE_KEY = 'sessionId';

// Repli en mémoire si le navigateur interdit localStorage
let memoryId: string | null = null;

// Identifiant anonyme du panier : généré une fois, puis conservé dans le navigateur
export function getSessionId(): string {
    try {
        let id = localStorage.getItem(STORAGE_KEY);
        if (!id) {
            id = crypto.randomUUID();
            localStorage.setItem(STORAGE_KEY, id);
        }
        return id;
    } catch {
        memoryId ??= crypto.randomUUID();
        return memoryId;
    }
}