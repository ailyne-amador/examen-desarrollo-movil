module.exports = {
  root: true,
  env: {
    jest: true,
  },
  extends: ['expo', 'plugin:react-native-a11y/android'],
  rules: {
    // El plan exige accessibilityHint solo cuando la acción no es obvia.
    'react-native-a11y/has-accessibility-hint': 'off',
  },
};
