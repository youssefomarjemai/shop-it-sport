import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Nettoie l'affichage entre deux tests
afterEach(() => {
    cleanup();
});