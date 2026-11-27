require('dotenv').config();
const dns = require('node:dns');

// Certains réseaux refusent les requêtes DNS SRV (mongodb+srv) :
// DNS_SERVERS impose un résolveur public (ex. 8.8.8.8,1.1.1.1)
if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(',').map((server) => server.trim()));
}

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => console.log(`API sur http://localhost:${PORT}`));
});