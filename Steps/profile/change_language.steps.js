const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('node:assert/strict');

Given('user is already on profile page', async function () {
  await this.profilePage.open();
  assert.equal(new URL(this.page.url()).pathname, '/profile');
});

When('user clicks {word} button', async function (language) {
  await this.profilePage.selectLanguage(language);
});

Then('{word} button is selected and displayed in green', async function (language) {
  await this.profilePage.assertLanguageButtonSelected(language);
});

Then('all profile content has changed to {word}', async function (language) {
  await this.profilePage.assertContentLanguage(language);
});
