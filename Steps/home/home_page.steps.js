const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('user has access to a web browser', function () {
  assert.ok(this.browser?.isConnected(), 'Expected an available Playwright browser');
  assert.ok(this.page, 'Expected an available browser page');
});

Given('user has an internet connection', async function () {
  await this.homePage.assertInternetConnection();
});

When('user opens the website URL', async function () {
  await this.homePage.open();
});

When('user observe the home page content', async function () {
  await this.homePage.assertMainContentVisible();
});

Then('homepage is displayed successfully', async function () {
  await this.homePage.assertHomePageDisplayed();
});

Then('the product name Explore Samosir is visible', async function () {
  await this.homePage.assertProductNameVisible();
});

Then('the tagline is displayed', async function () {
  await this.homePage.assertTaglineVisible();
});

Then('the explore CTA is visible', async function () {
  await this.homePage.assertExploreCtaVisible();
});

Given('user is on the home page', async function () {
  await this.homePage.open();
  await this.homePage.assertHomePageDisplayed();
});

When('user clicks the "Browse all places" CTA', async function () {
  await this.homePage.clickExploreCta();
});

When('user clicks the "Open map" CTA', async function () {
  await this.homePage.clickMapCta();
});

Then('User is successfully redirected to the explore page', async function () {
  await this.homePage.assertExplorePageDisplayed();
});

Then('User is successfully redirected to the map page', async function () {
  await this.homePage.assertMapPageDisplayed();
});

Then('the URL changes to {string}', async function (path) {
  await this.homePage.assertPathname(path);
});