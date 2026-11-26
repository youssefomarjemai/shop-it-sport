module.exports = {
    testEnvironment: 'node',
    setupFiles: ['<rootDir>/tests/setup.js'],
    testTimeout: 20000,
    collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
};