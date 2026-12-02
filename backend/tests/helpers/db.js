
const mongoose = require('mongoose');

const connect = () =>
    mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
    });

const disconnect = () => mongoose.disconnect();

module.exports = { connect, disconnect };
