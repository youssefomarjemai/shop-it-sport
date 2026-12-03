
jest.mock('@supabase/supabase-js', () => ({
    createClient: jest.fn(() => ({
        storage: {
            from: jest.fn(() => ({
                remove: jest.fn().mockResolvedValue({ error: null }),
            })),
        },
    })),
}));

process.env.SUPABASE_URL = 'https://shop-test.supabase.co';
process.env.SUPABASE_SECRET_KEY = 'test-secret-key';
process.env.SUPABASE_BUCKET = 'shop-it-sport-media';

const { createClient } = require('@supabase/supabase-js');
const { deletePublicFile } = require('../src/config/supabase');

const storage = createClient.mock.results[0].value.storage;

beforeEach(() => {
    jest.clearAllMocks();
});

describe('deletePublicFile', () => {
    it('does not delete media from an external host', async () => {
        await deletePublicFile(
            'https://images.example.test/storage/v1/object/public/shop-it-sport-media/images/item.jpg'
        );

        expect(storage.from).not.toHaveBeenCalled();
    });

    it('deletes media only from an allowed folder in the configured bucket', async () => {
        await deletePublicFile(
            'https://shop-test.supabase.co/storage/v1/object/public/shop-it-sport-media/images/item%20one.jpg'
        );

        expect(storage.from).toHaveBeenCalledWith('shop-it-sport-media');

        expect(
            storage.from.mock.results[0].value.remove
        ).toHaveBeenCalledWith([
            'images/item one.jpg',
        ]);
    });

    it('does not delete paths outside the managed media folders', async () => {
        await deletePublicFile(
            'https://shop-test.supabase.co/storage/v1/object/public/shop-it-sport-media/private/item.jpg'
        );

        expect(storage.from).not.toHaveBeenCalled();
    });
});
