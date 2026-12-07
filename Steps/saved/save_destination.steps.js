const { Given, When, Then } = require('@cucumber/cucumber');

const TARGET_DESTINATION_NAME = 'Aek Rangat Pangururan';

Given('user is on the Explore page', async function () {
  await this.explorePage.open();
});

Given('user is on the Saved page', async function () {
  await this.savedPage.openDirect();
});

Given('the destination has not been saved', async function () {
  await this.explorePage.assertDestinationNotSaved(TARGET_DESTINATION_NAME);
});

Given('the {string} destination has already been saved', async function (destinationName) {
  const returnToSavedPage = new URL(this.page.url()).pathname === '/saved';
  if (returnToSavedPage) {
    await this.explorePage.open();
  }

  await this.explorePage.ensureDestinationIsSaved(destinationName);

  if (returnToSavedPage) {
    await this.savedPage.open();
  }
});

Given('user has saved the destination {string}', async function (destinationName) {
  await this.explorePage.ensureDestinationIsSaved(destinationName);
});

Given('the interface language is English', async function () {
  await this.profilePage.open();
  await this.profilePage.selectLanguage('English');
  await this.explorePage.open();
});

Given('user has no saved destinations', async function () {
  await this.savedPage.open();
  await this.savedPage.assertNoSavedDestinations();
  await this.explorePage.open();
});

When(
  'user clicks the heart button directly on the {string} destination card',
  async function (destinationName) {
    await this.explorePage.saveDestinationFromCard(destinationName);
  },
);

When('user clicks the heart button on the {string} destination card', async function (destinationName) {
  await this.explorePage.unsaveDestinationFromCard(destinationName);
});

When(
  'user clicks the heart button on the {string} destination card in the Saved page',
  async function (destinationName) {
    await this.savedPage.unsaveDestinationFromCard(destinationName);
  },
);

When('user clicks the {string} destination card', async function (destinationName) {
  await this.explorePage.openDestinationDetailsPage(destinationName);
});

When('user clicks the heart button', async function () {
  await this.destinationDetailsPage.unsaveDestinationFromDetailsPage();
});

When('user is redirected to the destination details page', async function () {
  await this.destinationDetailsPage.assertRedirectedToDestinationDetailsPage();
});

When('user clicks the heart button on the destination details page', async function () {
  await this.destinationDetailsPage.clickDestinationDetailsHeartButton();
});

When('user opens the Saved page', async function () {
  await this.savedPage.open();
});

When('user clicks the Saved page on the left sidebar', async function () {
  await this.savedPage.open();
});

When('user navigates to the Saved page', async function () {
  await this.savedPage.open();
});

Then('the destination details page is displayed', async function () {
  await this.destinationDetailsPage.assertDestinationDetailsPageDisplayed();
});

Then('the Saved page is displayed successfully', async function () {
  await this.savedPage.assertSavedPageDisplayed();
});

Then('the Saved page displays the {string} empty-state message', async function (message) {
  await this.savedPage.assertEmptyStateMessageDisplayed(message);
});

Then('the {string} button is displayed', async function (buttonLabel) {
  await this.savedPage.assertBrowseDestinationsButtonDisplayed(buttonLabel);
});

Then('user can see that the heart button turns red', async function () {
  if (this.explorePage.selectedDestinationSurface === 'details') {
    await this.destinationDetailsPage.assertSelectedDestinationHeartIsRed();
    return;
  }

  await this.explorePage.assertSelectedDestinationCardHeartIsRed();
});

Then('user can see that the heart icon changes to its unsaved state', async function () {
  await this.explorePage.assertSelectedDestinationCardHeartIsUnsaved();
});

Then('the heart icon changes to its unsaved state', async function () {
  if (this.savedPage.selectedDestinationName) {
    await this.explorePage.open();
    await this.explorePage.assertSelectedDestinationCardHeartIsUnsaved();
    await this.savedPage.openDirect();
    return;
  }

  await this.destinationDetailsPage.assertSelectedDestinationDetailsHeartIsUnsaved();
});

Then('user can see the selected destination on the Saved page', async function () {
  await this.savedPage.assertDestinationVisible(this.explorePage.selectedDestinationName);
});

Then('user can no longer see the selected destination on the Saved page', async function () {
  await this.savedPage.assertDestinationNotVisible(this.explorePage.selectedDestinationName);
});

Then('the selected destination is no longer displayed on the Saved page', async function () {
  await this.savedPage.assertDestinationNotVisible(this.explorePage.selectedDestinationName);
});

Then('the selected destination is removed from the Saved page', async function () {
  await this.savedPage.assertDestinationNotVisible(this.savedPage.selectedDestinationName);
});
