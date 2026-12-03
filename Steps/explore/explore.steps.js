const { Given, When, Then } = require('@cucumber/cucumber');

Given('user is on the explore page', async function () {
  await this.exploreListingPage.open();
  await this.exploreListingPage.assertPageDisplayed();
});

Given('user has applied the search keyword {string}', async function (keyword) {
  await this.exploreListingPage.applySearchKeywordForReset(keyword);
});

Given('no destinations match the search keyword {string}', async function (keyword) {
  await this.exploreListingPage.captureDestinationPathsBeforeSearch();
  await this.exploreListingPage.searchForKeyword(keyword);
  await this.exploreListingPage.assertNoDestinationCardsDisplayed();
});

Given(
  'user has applied the {string} district and {string} category filters',
  async function (district, category) {
    await this.exploreListingPage.openFilters();
    await this.exploreListingPage.selectDistrict(district);
    await this.exploreListingPage.selectCategory(category);
    await this.exploreListingPage.assertShowPlacesCountDisplayed();
    await this.exploreListingPage.clickShowPlaces();
  },
);

When('user clicks the explore button on the left sidebar', async function () {
  await this.exploreListingPage.clickExploreSidebar();
});

When('user clicks the search bar', async function () {
  await this.exploreListingPage.clickSearchBar();
});

When('user enters the keyword {string}', async function (keyword) {
  await this.exploreListingPage.searchForKeyword(keyword);
});

When('user enters the keyword {string} in the search bar', async function (keyword) {
  await this.exploreListingPage.searchForKeyword(keyword);
});

When('user clicks the clear filters button in the empty state', async function () {
  await this.exploreListingPage.clickClearFiltersInEmptyState();
});

When('user clicks the filters button', async function () {
  await this.exploreListingPage.openFilters();
});

When('user selects {string} in the district section', async function (district) {
  await this.exploreListingPage.selectDistrict(district);
});

When('user selects {string} in the category section', async function (category) {
  await this.exploreListingPage.selectCategory(category);
});

Then('the explore page is displayed successfully', async function () {
  await this.exploreListingPage.assertPageDisplayed();
});

Then('the destination list is displayed in card format', async function () {
  await this.exploreListingPage.assertDestinationCardsDisplayed();
});

Then('each card displays the destination name, category, and location', async function () {
  await this.exploreListingPage.assertDestinationDetailsDisplayed();
});

Then('destination images are displayed if available', async function () {
  await this.exploreListingPage.assertAvailableImagesDisplayed();
});

Then('the search results are updated successfully', async function () {
  await this.exploreListingPage.assertSearchResultsUpdated();
});

Then('no destination cards are displayed', async function () {
  await this.exploreListingPage.assertNoDestinationCardsDisplayed();
});

Then('the "No destinations found" message is displayed', async function () {
  await this.exploreListingPage.assertNoDestinationsFoundMessageDisplayed();
});

Then('the reset button is displayed', async function () {
  await this.exploreListingPage.assertResetButtonDisplayed();
});

Then('the destination list displays destinations whose names match the search keyword', async function () {
  await this.exploreListingPage.assertDestinationNamesMatchSearch();
});

Then('autocomplete suggestions related to the keyword are displayed', async function () {
  await this.exploreListingPage.assertAutocompleteSuggestionsDisplayed();
});

When('user selects the suggestion {string}', async function (suggestion) {
  await this.exploreListingPage.selectAutocompleteSuggestion(suggestion);
});

Then('the selected suggestion is applied successfully', async function () {
  await this.exploreListingPage.assertSelectedSuggestionApplied();
});

Then('destination details are displayed for the selected suggestion', async function () {
  await this.exploreListingPage.assertSelectedSuggestionDetailsDisplayed();
});

Then('the "Show places" button displays the number of matching destinations', async function () {
  await this.exploreListingPage.assertShowPlacesCountDisplayed();
});

When('user clicks the "Show places" button', async function () {
  await this.exploreListingPage.clickShowPlaces();
});

When('user clicks the reset button', async function () {
  await this.exploreListingPage.clickResetFilters();
});

When('user clicks the "Show places" button after resetting filters', async function () {
  await this.exploreListingPage.clickShowPlacesAfterReset();
});

When('user reloads the page', async function () {
  await this.exploreListingPage.reloadPage();
});

Then('the destination list is updated successfully', async function () {
  await this.exploreListingPage.assertFilteredDestinationListUpdated();
});

Then('the selected filters remain active', async function () {
  await this.exploreListingPage.assertSelectedFiltersRemainActive();
});

Then('the destination list displays the same results', async function () {
  await this.exploreListingPage.assertDestinationListUnchanged();
});

Then('the URL retains the selected filter parameters', async function () {
  await this.exploreListingPage.assertFilterParametersRetained();
});

Then('the search keyword is cleared', async function () {
  await this.exploreListingPage.assertSearchKeywordCleared();
});

Then('all selected filters are cleared', async function () {
  await this.exploreListingPage.assertSelectedFiltersCleared();
});

Then('the destination list is displayed without search and filters parameters', async function () {
  await this.exploreListingPage.assertDestinationListUnfiltered();
});

Then('the destination list is displayed without search filtering', async function () {
  await this.exploreListingPage.assertDestinationListUnfiltered();
});

Then('the URL is cleared of search and filter parameters', async function () {
  await this.exploreListingPage.assertSearchAndFilterParametersCleared();
});

Then('the URL is cleared of search filtering', async function () {
  await this.exploreListingPage.assertSearchParameterCleared();
});

Then('all displayed destinations belong to the {string} district', async function (district) {
  await this.exploreListingPage.assertAllDestinationsBelongToDistrict(district);
});

Then('all displayed destinations belong to the {string} category', async function (category) {
  await this.exploreListingPage.assertAllDestinationsBelongToCategory(category);
});
