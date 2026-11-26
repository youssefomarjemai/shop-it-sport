const mongoose = require('mongoose');

const connect = () => mongoose.connect(process.env.MONGODB_URI);

const disconnect = () => mongoose.disconnect();

module.exports = { connect, disconnect };