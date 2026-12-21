/** @type {import('jest').Config} */
module.exports = {
  preset: 'react-native',
  testMatch: ['**/__tests__/**/*.test.ts', '**/__tests__/**/*.test.tsx'],
  // pnpm nests packages under node_modules/.pnpm/<pkg>/node_modules/<pkg>, so let
  // the `.pnpm` segment pass and apply the React Native allow-list to the inner one.
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm|(jest-)?react-native|@react-native(-community)?))',
  ],
};
