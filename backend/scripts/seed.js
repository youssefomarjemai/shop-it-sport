require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../src/models/Product');

const products = [
    { name: 'Ballon de football taille 5', description: 'Ballon de match thermocollé, taille 5, surface antidérapante.', price: 29.99, category: 'football', stock: 40 },
    { name: 'Chaussures de football à crampons', description: 'Chaussures à crampons moulés pour terrain sec, tige respirante.', price: 79.9, category: 'football', stock: 18 },
    { name: 'Maillot d\'entraînement', description: 'Maillot léger en tissu respirant, séchage rapide.', price: 24.5, category: 'football', stock: 30 },
    { name: 'Chaussures de running route', description: 'Chaussures de course avec semelle amortissante, pour la route.', price: 99.99, category: 'running', stock: 15 },
    { name: 'Montre GPS de course', description: 'Montre GPS avec suivi de la fréquence cardiaque et autonomie de 14 jours.', price: 189, category: 'running', stock: 8 },
    { name: 'Haltères réglables 20 kg', description: 'Paire d\'haltères réglables de 2 à 20 kg, verrouillage rapide.', price: 129.9, category: 'fitness', stock: 12 },
    { name: 'Tapis de yoga antidérapant', description: 'Tapis de 6 mm d\'épaisseur, antidérapant, avec sangle de transport.', price: 22.9, category: 'fitness', stock: 35 },
    { name: 'Corde à sauter lestée', description: 'Corde à sauter à roulements, poignées ergonomiques.', price: 14.99, category: 'fitness', stock: 50 },
    { name: 'Lunettes de natation', description: 'Lunettes anti-buée avec protection UV et bandeau ajustable.', price: 17.5, category: 'natation', stock: 28 },
    { name: 'Maillot de bain de compétition', description: 'Maillot en tissu résistant au chlore, coupe sportive.', price: 34.9, category: 'natation', stock: 20 },
    { name: 'Raquette de tennis adulte', description: 'Raquette en graphite, 290 g, tamis de 100 pouces.', price: 119, category: 'raquette', stock: 9 },
    { name: 'Gourde isotherme 750 ml', description: 'Gourde en inox gardant le froid 24 h, bouchon anti-fuite.', price: 19.99, category: 'accessoires', stock: 0 },
];

const run = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log(`Connecté à la base : ${mongoose.connection.name}`);

    // 1. Test de validation : ce produit doit être REJETÉ
    try {
        await Product.create({ name: 'X', price: -5, category: 'inconnue', stock: 1.5 });
        console.error('ERREUR : le produit invalide a été accepté');
        process.exitCode = 1;
    } catch (err) {
        console.log('Validation OK, produit invalide rejeté :');
        Object.values(err.errors).forEach((e) => console.log(`  - ${e.message}`));
    }

    // 2. Réinitialisation du catalogue puis insertion
    await Product.deleteMany({});
    const created = await Product.insertMany(products);
    console.log(`${created.length} produits insérés`);

    await mongoose.disconnect();
};

run().catch((err) => {
    console.error('Échec du seed :', err.message);
    process.exit(1);
});