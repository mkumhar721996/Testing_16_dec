const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/** @type {import('@react-native/metro-config').MetroConfig} */
const config = {
  // theme.ts reads design-system/tokens.json from outside the app folder.
  watchFolders: [path.resolve(__dirname, '../../design-system')],
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
