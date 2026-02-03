module.exports = ({ config }) => {
  const isDevBuild =
    process.env.EAS_BUILD_PROFILE === 'development' ||
    process.env.EXPO_DEV_BUILD === 'true' ||
    process.env.NODE_ENV === 'development';

  if (!isDevBuild) {
    return config;
  }

  return {
    ...config,
    updates: {
      ...config.updates,
      enabled: false,
      checkAutomatically: 'NEVER',
      fallbackToCacheTimeout: 0,
    },
  };
};
