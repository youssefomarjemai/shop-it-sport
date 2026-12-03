
require('dotenv').config({ quiet: true });

const dns = require('node:dns');

if (process.env.DNS_SERVERS) {
    dns.setServers(
        process.env.DNS_SERVERS
            .split(',')
            .map((server) => server.trim())
    );
}

process.env.NODE_ENV = 'test';
process.env.CLIENT_URL =
    process.env.CLIENT_URL || 'http://localhost:5173';

// Secret JWT réservé aux tests
process.env.JWT_SECRET =
    'test-secret-shopit-sport-0123456789-abcdef';

// Les tests ne doivent jamais utiliser les identifiants Supabase du .env.
process.env.SUPABASE_URL = 'https://shop-it-sport-test.invalid';
process.env.SUPABASE_SECRET_KEY = 'test-only-not-a-real-key';
process.env.SUPABASE_BUCKET = 'shop-it-sport-test';

// Les tests utilisent une base dédiée,
// jamais la base de développement.
process.env.MONGODB_URI = (process.env.MONGODB_URI || '').replace(
    /\/[^/?]+\?/,
    '/techstore_test?'
);

if (!process.env.MONGODB_URI.includes('/techstore_test?')) {
    throw new Error(
        'MONGODB_URI doit contenir un nom de base suivi de « ? » (ex. .../techstore?retryWrites=true)'
    );
}
