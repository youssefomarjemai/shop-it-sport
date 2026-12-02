
require('dotenv').config();

const mongoose = require('mongoose');
const readline = require('readline');
const User = require('../src/models/User');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

async function main() {
    try {
        const email = (await ask('Email du compte admin : '))
            .trim()
            .toLowerCase();

        if (!email) throw new Error('Email obligatoire');

        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI manquant dans .env');
        }

        await mongoose.connect(process.env.MONGODB_URI);

        const user = await User.findOne({ email });

        if (!user) {
            throw new Error(
                'Compte introuvable. Inscris-toi d’abord normalement sur Shop-It Sport.'
            );
        }

        user.role = 'admin';
        await user.save();

        console.log(`Compte ${user.email} promu administrateur.`);
    } catch (error) {
        console.error('Erreur :', error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

main();
