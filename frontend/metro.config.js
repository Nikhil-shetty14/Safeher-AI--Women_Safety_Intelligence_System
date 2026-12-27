const os = require('os');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Cap Metro worker isolates to prevent V8 Zone OOM on 8 GB Windows hosts while preserving parallel bundling
config.maxWorkers = Math.max(1, Math.min(2, os.cpus().length));

module.exports = config;
