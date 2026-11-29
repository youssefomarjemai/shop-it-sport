import { describe, expect, it } from 'vitest';
import { formatPrice } from './format';

// Intl insère des espaces insécables : on les remplace par des espaces normaux pour comparer
const normalize = (text: string) => text.replace(/\s/g, ' ');

describe('formatPrice', () => {
    it.each([
        [29.99, '29,99 €'],
        [1299.99, '1 299,99 €'],
        [0, '0,00 €'],
        [14.5, '14,50 €'],
    ])('formate %s en euros', (value, expected) => {
        expect(normalize(formatPrice(value))).toBe(expected);
    });
});