
const mongoose = require('mongoose');
const os = require('node:os');

const connect = () =>
    mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,

        // Correctif pour le pilote MongoDB 7.6+ avec Jest
        runtimeAdapters: {
            os,
        },
    });

const disconnect = () => mongoose.disconnect();

module.exports = {
    connect,
    disconnect,
};
