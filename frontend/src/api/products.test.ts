import { describe, expect, it } from 'vitest';
import { createProductFormData, type ProductPayload } from './products';

const product: ProductPayload = {
    name: 'Ballon de test',
    description: 'Description',
    price: 20,
    category: 'football',
    stock: 3,
    image: 'https://images.example.test/old.jpg',
};

describe('createProductFormData', () => {
    it('sends an optional image file without losing the existing image URL', () => {
        const imageFile = new File(['image'], 'product.webp', {
            type: 'image/webp',
        });
        const data = createProductFormData(product, null, imageFile);

        expect(data.get('image')).toBe(product.image);
        expect(data.get('imageFile')).toBe(imageFile);
    });

    it('preserves URL-only image updates when no file is selected', () => {
        const data = createProductFormData(product);

        expect(data.get('image')).toBe(product.image);
        expect(data.get('imageFile')).toBeNull();
    });
});
