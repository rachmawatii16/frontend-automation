module.exports = {
  default: {
    paths: ['Features/**/*.feature'],
    require: ['Steps/**/*.js', 'support/**/*.js'],
    format: ['progress'],
    parallel: 1,
  },
};
