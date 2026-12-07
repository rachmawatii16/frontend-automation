const { Given, When, Then } = require('@cucumber/cucumber');

Given('user is on the explore page', async function () {
  await this.explorePage.open();
  await this.explorePage.assertPageDisplayed();
});

Given('user has applied the search keyword {string}', async function (keyword) {
  await this.explorePage.applySearchKeywordForReset(keyword);
});

Given('no destinations match the search keyword {string}', async function (keyword) {
  await this.explorePage.captureDestinationPathsBeforeSearch();
  await this.explorePage.searchForKeyword(keyword);
  await this.explorePage.assertNoDestinationCardsDisplayed();
});

Given(
  'user has applied the {string} district and {string} category filters',
  async function (district, category) {
    await this.explorePage.openFilters();
    await this.explorePage.selectDistrict(district);
    await this.explorePage.selectCategory(category);
    await this.explorePage.assertShowPlacesCountDisplayed();
    await this.explorePage.clickShowPlaces();
  },
);

When('user clicks the explore button on the left sidebar', async function () {
  await this.explorePage.clickExploreSidebar();
});

When('user clicks the search bar', async function () {
  await this.explorePage.clickSearchBar();
});

When('user enters the keyword {string}', async function (keyword) {
  await this.explorePage.searchForKeyword(keyword);
});

When('user enters the keyword {string} in the search bar', async function (keyword) {
  await this.explorePage.searchForKeyword(keyword);
});

When('user clicks the clear filters button in the empty state', async function () {
  await this.explorePage.clickClearFiltersInEmptyState();
});

When('user clicks the filters button', async function () {
  await this.explorePage.openFilters();
});

When('user selects {string} in the district section', async function (district) {
  await this.explorePage.selectDistrict(district);
});

When('user selects {string} in the category section', async function (category) {
  await this.explorePage.selectCategory(category);
});

Then('the explore page is displayed successfully', async function () {
  await this.explorePage.assertPageDisplayed();
});

Then('the destination list is displayed in card format', async function () {
  await this.explorePage.assertDestinationCardsDisplayed();
});

Then('each card displays the destination name, category, and location', async function () {
  await this.explorePage.assertDestinationDetailsDisplayed();
});

Then('destination images are displayed if available', async function () {
  await this.explorePage.assertAvailableImagesDisplayed();
});

Then('the search results are updated successfully', async function () {
  await this.explorePage.assertSearchResultsUpdated();
});

Then('no destination cards are displayed', async function () {
  await this.explorePage.assertNoDestinationCardsDisplayed();
});

Then('the "No destinations found" message is displayed', async function () {
  await this.explorePage.assertNoDestinationsFoundMessageDisplayed();
});

Then('the reset button is displayed', async function () {
  await this.explorePage.assertResetButtonDisplayed();
});

Then('the destination list displays destinations whose names match the search keyword', async function () {
  await this.explorePage.assertDestinationNamesMatchSearch();
});

Then('autocomplete suggestions related to the keyword are displayed', async function () {
  await this.explorePage.assertAutocompleteSuggestionsDisplayed();
});

When('user selects the suggestion {string}', async function (suggestion) {
  await this.explorePage.selectAutocompleteSuggestion(suggestion);
});

Then('the selected suggestion is applied successfully', async function () {
  await this.explorePage.assertSelectedSuggestionApplied();
});

Then('destination details are displayed for the selected suggestion', async function () {
  await this.destinationDetailsPage.assertSelectedSuggestionDetailsDisplayed(
    this.explorePage.selectedSuggestion,
  );
});

Then('the "Show places" button displays the number of matching destinations', async function () {
  await this.explorePage.assertShowPlacesCountDisplayed();
});

When('user clicks the "Show places" button', async function () {
  await this.explorePage.clickShowPlaces();
});

When('user clicks the reset button', async function () {
  await this.explorePage.clickResetFilters();
});

When('user clicks the "Show places" button after resetting filters', async function () {
  await this.explorePage.clickShowPlacesAfterReset();
});

When('user reloads the page', async function () {
  await this.explorePage.reloadPage();
});

Then('the destination list is updated successfully', async function () {
  await this.explorePage.assertFilteredDestinationListUpdated();
});

Then('the selected filters remain active', async function () {
  await this.explorePage.assertSelectedFiltersRemainActive();
});

Then('the destination list displays the same results', async function () {
  await this.explorePage.assertDestinationListUnchanged();
});

Then('the URL retains the selected filter parameters', async function () {
  await this.explorePage.assertFilterParametersRetained();
});

Then('the search keyword is cleared', async function () {
  await this.explorePage.assertSearchKeywordCleared();
});

Then('all selected filters are cleared', async function () {
  await this.explorePage.assertSelectedFiltersCleared();
});

Then('the destination list is displayed without search and filters parameters', async function () {
  await this.explorePage.assertDestinationListUnfiltered();
});

Then('the destination list is displayed without search filtering', async function () {
  await this.explorePage.assertDestinationListUnfiltered();
});

Then('the URL is cleared of search and filter parameters', async function () {
  await this.explorePage.assertSearchAndFilterParametersCleared();
});

Then('the URL is cleared of search filtering', async function () {
  await this.explorePage.assertSearchParameterCleared();
});

Then('all displayed destinations belong to the {string} district', async function (district) {
  await this.explorePage.assertAllDestinationsBelongToDistrict(district);
});

Then('all displayed destinations belong to the {string} category', async function (category) {
  await this.explorePage.assertAllDestinationsBelongToCategory(category);
});
