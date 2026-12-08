const common = {
  require: ['Steps/**/*.js', 'support/**/*.js'],
  format: ['progress'],
  parallel: 1,
  worldParameters: {
    headless: false,
    trace: false,
  },
};

module.exports = {
  default: {
    ...common,
    paths: ['Features/**/*.feature'],
  },
  home: {
    ...common,
    paths: ['Features/home/home_page.feature'],
  },
  explore: {
    ...common,
    paths: ['Features/explore/explore.feature'],
  },
  saved: {
    ...common,
    paths: ['Features/saved/save_destination.feature'],
  },
  profile: {
    ...common,
    paths: ['Features/profile/change_language.feature'],
  },
  headless: {
    worldParameters: {
      headless: true,
    },
  },
  trace: {
    worldParameters: {
      trace: true,
    },
  },
  report: {
    format: [['html', 'test-results/cucumber.html']],
    formatOptions: {
      html: {
        externalAttachments: true,
      },
    },
  },
};
