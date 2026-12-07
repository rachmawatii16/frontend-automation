const { After, Before, setDefaultTimeout } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const { ExplorePage } = require('../pages/explore/explore.page');
const { DestinationDetailsPage } = require('../pages/destination-details/destination-details.page');
const { HomePage } = require('../pages/home/home.page');
const { ProfilePage } = require('../pages/profile/profile.page');
const { SavedPage } = require('../pages/saved/saved.page');

setDefaultTimeout(30_000);

Before(async function () {
  this.browser = await chromium.launch({ headless: false });
  this.context = await this.browser.newContext();
  this.page = await this.context.newPage();
  const destinationSelection = {
    selectedDestinationName: null,
    selectedDestinationSurface: null,
  };
  this.explorePage = new ExplorePage(this.page, destinationSelection);
  this.destinationDetailsPage = new DestinationDetailsPage(this.page, destinationSelection);
  this.homePage = new HomePage(this.page);
  this.profilePage = new ProfilePage(this.page);
  this.savedPage = new SavedPage(this.page);
});

After(async function () {
  if (this.browser) {
    await this.browser.close();
  }
});
