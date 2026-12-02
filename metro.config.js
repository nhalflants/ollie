// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// assets/bible/bible.db is bundled as an asset and copied by SQLiteProvider (src/domains/books/bible-db.ts).
config.resolver.assetExts.push("db");

module.exports = config;
