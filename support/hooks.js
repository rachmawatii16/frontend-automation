const { After, Before, setDefaultTimeout } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const { ExploreListingPage } = require('../pages/explore/explore.page');
const { ExplorePage } = require('../pages/saved/explore.page');
const { HomePage } = require('../pages/home/home.page');
const { ProfilePage } = require('../pages/profile/profile.page');
const { SavedPage } = require('../pages/saved/saved.page');

setDefaultTimeout(30_000);

Before(async function () {
  this.browser = await chromium.launch({ headless: false });
  this.context = await this.browser.newContext();
  this.page = await this.context.newPage();
  this.exploreListingPage = new ExploreListingPage(this.page);
  this.homePage = new HomePage(this.page);
  this.profilePage = new ProfilePage(this.page);
  this.explorePage = new ExplorePage(this.page);
  this.savedPage = new SavedPage(this.page);
});

After(async function () {
  if (this.browser) {
    await this.browser.close();
  }
});
