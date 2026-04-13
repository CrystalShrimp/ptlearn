const { createDefaultPreset } = require('ts-jest');

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  transform: {
    ...tsJestTransformCfg,
  },
  // Ensure ts-jest runs correctly under projects using ESM package type
  globals: {
    'ts-jest': {
      useESM: true,
    },
  },
};
