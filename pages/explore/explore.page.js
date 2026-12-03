const assert = require('node:assert/strict');

class ExploreListingPage {
  constructor(page) {
    this.page = page;
    this.searchKeyword = null;
    this.initialDestinationCount = null;
    this.selectedSuggestion = null;
    this.selectedDistrict = null;
    this.selectedCategory = null;
    this.expectedFilteredCount = null;
    this.destinationPathsBeforeReload = null;
    this.destinationPathsBeforeSearch = null;
    this.filtersReset = false;
  }

  get baseUrl() {
    return (process.env.BASE_URL || 'https://samosirgo.web.id').replace(/\/+$/, '');
  }

  getDestinationCards() {
    return this.page.locator('main a[href^="/destination/"]');
  }

  async open() {
    await this.page.goto(`${this.baseUrl}/explore`, { waitUntil: 'domcontentloaded' });
  }

  async openFilters() {
    const filtersButton = await this.findUniqueLocator('Filters button', [
      {
        strategy: 'CSS',
        locator: this.page.locator('main button[aria-haspopup="dialog"]'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator('xpath=//main//button[@aria-haspopup="dialog"]'),
      },
    ]);

    await filtersButton.click();
    const dialog = await this.getFilterDialog();
    await dialog.waitFor({ state: 'visible' });
  }

  async selectDistrict(district) {
    const option = await this.getFilterOption(district);
    await option.click();
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
    this.selectedDistrict = district;
  }

  async selectCategory(category) {
    const option = await this.getFilterOption(category);
    await option.click();
    assert.equal(await option.getAttribute('aria-pressed'), 'true');
    this.selectedCategory = category;
  }

  async assertShowPlacesCountDisplayed() {
    assert.ok(
      this.selectedDistrict || this.selectedCategory,
      'Select at least one filter before checking the result count',
    );

    const showPlacesButton = await this.getShowPlacesButton();
    const label = (await showPlacesButton.innerText()).trim();
    const countMatch = /^(?:Show|Tampilkan)\s+(\d+)\s+(?:places?|tempat)$/i.exec(label);

    assert.ok(countMatch, `Expected a matching destination count in "${label}"`);
    this.expectedFilteredCount = Number(countMatch[1]);
    assert.ok(this.expectedFilteredCount > 0, 'Expected at least one matching destination');
  }

  async clickShowPlaces() {
    if (!this.expectedFilteredCount) {
      await this.assertShowPlacesCountDisplayed();
    }

    const showPlacesButton = await this.getShowPlacesButton();
    await showPlacesButton.click();
    const expectedDistrict = this.selectedDistrict || null;
    const expectedCategory = this.selectedCategory
      ? this.selectedCategory.toLowerCase()
      : null;
    await this.page.waitForURL((url) => (
      url.pathname === '/explore'
      && url.searchParams.get('district') === expectedDistrict
      && url.searchParams.get('cat') === expectedCategory
    ));

    await this.page.waitForFunction(
      (expectedCount) => document.querySelectorAll('main a[href^="/destination/"]').length
        === expectedCount,
      this.expectedFilteredCount,
    );
  }

  async clickResetFilters() {
    assert.ok(this.selectedDistrict, 'Select a district before resetting filters');
    assert.ok(this.selectedCategory, 'Select a category before resetting filters');

    const dialog = await this.getFilterDialog();
    const resetButton = await this.findUniqueLocator('Reset filters button', [
      { strategy: 'ID', locator: dialog.locator('#reset-filters') },
      {
        strategy: 'CSS',
        locator: dialog.locator('button').filter({ hasText: /^(?:Reset|Atur ulang)$/i }),
      },
      {
        strategy: 'XPath',
        locator: dialog.locator(
          'xpath=.//button[normalize-space(.)="Reset" or normalize-space(.)="Atur ulang"]',
        ),
      },
    ]);

    await resetButton.click();
    this.filtersReset = true;
  }

  async clickShowPlacesAfterReset() {
    assert.ok(this.filtersReset, 'Reset the selected filters before applying the reset');

    const showPlacesButton = await this.getShowPlacesButton();
    const label = (await showPlacesButton.innerText()).trim();
    const countMatch = /^(?:Show|Tampilkan)\s+(\d+)\s+(?:places?|tempat)$/i.exec(label);

    assert.ok(countMatch, `Expected a destination count in "${label}" after resetting filters`);
    const expectedCount = Number(countMatch[1]);
    assert.equal(
      expectedCount,
      this.initialDestinationCount,
      'Expected reset filters to restore the full destination count',
    );

    await showPlacesButton.click();
    await this.page.waitForURL((url) => (
      url.pathname === '/explore'
      && !['q', 'district', 'cat'].some((parameter) => url.searchParams.has(parameter))
    ));
    await this.page.waitForFunction(
      (count) => document.querySelectorAll('main a[href^="/destination/"]').length === count,
      expectedCount,
    );
  }

  async applySearchKeywordForReset(keyword) {
    await this.captureDestinationPathsBeforeSearch();
    await this.searchForKeyword(keyword);
    await this.assertSearchResultsUpdated();

    const searchBar = await this.getSearchBar();
    await searchBar.press('Enter');
    await this.page.waitForFunction(
      (input) => input.getAttribute('aria-expanded') === 'false',
      await searchBar.elementHandle(),
    );
  }

  async captureDestinationPathsBeforeSearch() {
    this.destinationPathsBeforeSearch = await this.getDestinationPaths();
  }

  async reloadPage() {
    assert.ok(this.expectedFilteredCount, 'Apply filters before reloading the page');
    this.destinationPathsBeforeReload = await this.getDestinationPaths();
    assert.equal(this.destinationPathsBeforeReload.length, this.expectedFilteredCount);

    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.page.waitForFunction(
      (expectedCount) => document.querySelectorAll('main a[href^="/destination/"]').length
        === expectedCount,
      this.expectedFilteredCount,
    );
  }

  async assertFilteredDestinationListUpdated() {
    assert.ok(this.expectedFilteredCount, 'Select filters and check the matching count first');

    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.equal(count, this.expectedFilteredCount);
  }

  async assertSelectedFiltersRemainActive() {
    assert.ok(this.selectedDistrict, 'Select a district before checking the persisted filters');
    assert.ok(this.selectedCategory, 'Select a category before checking the persisted filters');

    await this.openFilters();
    for (const optionName of [this.selectedDistrict, this.selectedCategory]) {
      const option = await this.getFilterOption(optionName);
      assert.equal(
        await option.getAttribute('aria-pressed'),
        'true',
        `Expected the "${optionName}" filter to remain active after reload`,
      );
    }
  }

  async assertDestinationListUnchanged() {
    assert.ok(
      this.destinationPathsBeforeReload,
      'Capture the destination list before reloading the page',
    );

    const destinationPathsAfterReload = await this.getDestinationPaths();
    assert.deepEqual(
      destinationPathsAfterReload.sort(),
      [...this.destinationPathsBeforeReload].sort(),
      'Expected the same destinations to remain after reload',
    );
  }

  async assertFilterParametersRetained() {
    assert.ok(this.selectedDistrict, 'Select a district before checking the URL');
    assert.ok(this.selectedCategory, 'Select a category before checking the URL');

    const url = new URL(this.page.url());
    assert.equal(url.pathname, '/explore');
    assert.equal(url.searchParams.get('district'), this.selectedDistrict);
    assert.equal(url.searchParams.get('cat'), this.selectedCategory.toLowerCase());
  }

  async assertSearchKeywordCleared() {
    assert.ok(this.searchKeyword, 'Apply a search keyword before checking that it was cleared');

    const searchBar = await this.getSearchBar();
    assert.equal(await searchBar.inputValue(), '');
  }

  async assertSelectedFiltersCleared() {
    assert.ok(this.selectedDistrict, 'Select a district before checking that filters were cleared');
    assert.ok(this.selectedCategory, 'Select a category before checking that filters were cleared');

    await this.openFilters();
    const dialog = await this.getFilterDialog();
    const activeFilters = dialog.locator('button[aria-pressed="true"]');
    assert.equal(await activeFilters.count(), 0, 'Expected all filter options to be cleared');

    for (const optionName of [this.selectedDistrict, this.selectedCategory]) {
      const option = await this.getFilterOption(optionName);
      assert.equal(
        await option.getAttribute('aria-pressed'),
        'false',
        `Expected the "${optionName}" filter to be cleared`,
      );
    }
  }

  async assertDestinationListUnfiltered() {
    assert.ok(
      this.destinationPathsBeforeSearch,
      'Capture the destination list before applying search',
    );

    const destinationPathsAfterClear = await this.getDestinationPaths();
    assert.deepEqual(
      destinationPathsAfterClear.sort(),
      [...this.destinationPathsBeforeSearch].sort(),
      'Expected the original destination list after clearing the search',
    );
  }

  async assertSearchAndFilterParametersCleared() {
    const url = new URL(this.page.url());
    assert.equal(url.pathname, '/explore');
    assert.equal(url.searchParams.size, 0, 'Expected search and filter parameters to be cleared');
  }

  async assertSearchParameterCleared() {
    const url = new URL(this.page.url());
    assert.equal(url.pathname, '/explore');
    assert.equal(url.searchParams.has('q'), false, 'Expected the search parameter to be cleared');
  }

  async getDestinationPaths() {
    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.ok(count > 0, 'Expected destination cards');

    const destinationPaths = [];
    for (let index = 0; index < count; index += 1) {
      const destinationPath = await cards.nth(index).getAttribute('href');
      assert.ok(destinationPath, `Expected destination card ${index + 1} to have a detail link`);
      destinationPaths.push(destinationPath);
    }

    return destinationPaths;
  }

  async assertAllDestinationsBelongToDistrict(district) {
    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.ok(count > 0, 'Expected filtered destination cards');

    for (let index = 0; index < count; index += 1) {
      const location = await this.findUniqueLocator(`location in destination card ${index + 1}`, [
        { strategy: 'CSS', locator: cards.nth(index).locator('p').nth(0) },
        { strategy: 'XPath', locator: cards.nth(index).locator('xpath=(.//p)[1]') },
      ]);
      const locationText = (await location.innerText()).trim();

      assert.ok(
        locationText.toLowerCase().includes(district.toLowerCase()),
        `Expected "${locationText}" to belong to the "${district}" district`,
      );
    }
  }

  async assertAllDestinationsBelongToCategory(category) {
    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.ok(count > 0, 'Expected filtered destination cards');

    const destinationPaths = [];
    for (let index = 0; index < count; index += 1) {
      const destinationPath = await cards.nth(index).getAttribute('href');
      assert.ok(destinationPath, `Expected destination card ${index + 1} to have a detail link`);
      destinationPaths.push(destinationPath);
    }

    for (const destinationPath of destinationPaths) {
      await this.page.goto(new URL(destinationPath, this.baseUrl).toString(), {
        waitUntil: 'domcontentloaded',
      });

      const categoryLabel = await this.findUniqueLocator(
        `complete category list for ${destinationPath}`,
        [
          { strategy: 'CSS', locator: this.page.locator('main article h1 ~ p') },
          {
            strategy: 'XPath',
            locator: this.page.locator('xpath=//main/article//h1/following-sibling::p[1]'),
          },
        ],
      );
      await categoryLabel.waitFor({ state: 'visible' });
      const categoryText = (await categoryLabel.innerText()).trim();
      const categories = categoryText
        .split('•')
        .map((label) => label.trim().replace(/^.*?\s+/, '').toLowerCase());

      assert.ok(
        categories.includes(category.toLowerCase()),
        `Expected destination ${destinationPath} to belong to the "${category}" category; `
          + `detail page showed "${categoryText}"`,
      );
    }
  }

  async clickExploreSidebar() {
    const exploreLink = await this.findUniqueLocator('Explore sidebar link', [
      {
        strategy: 'CSS',
        locator: this.page.locator('nav[aria-label="Main navigation"] a[href="/explore"]:visible'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//nav[@aria-label="Main navigation" and contains(@class, "flex-col")]//a[@href="/explore"]',
        ),
      },
    ]);

    assert.equal(await exploreLink.isVisible(), true, 'Expected the Explore sidebar link to be visible');
    await exploreLink.click();
  }

  async clickSearchBar() {
    const searchBar = await this.getSearchBar();
    await searchBar.click();
  }

  async searchForKeyword(keyword) {
    assert.ok(keyword.trim(), 'Expected a non-empty search keyword');
    this.searchKeyword = keyword;
    const searchBar = await this.getSearchBar();
    await searchBar.fill(keyword);
  }

  async assertPageDisplayed() {
    await this.page.waitForURL((url) => url.pathname === '/explore');
    await this.page.locator('main').waitFor({ state: 'visible' });

    const cards = this.getDestinationCards();
    await cards.first().waitFor({ state: 'visible' });
    this.initialDestinationCount = await cards.count();
    assert.ok(this.initialDestinationCount, 'Expected destination cards on the explore page');
  }

  async assertSearchResultsUpdated() {
    assert.ok(this.searchKeyword, 'Enter a search keyword before checking results');
    assert.ok(
      this.initialDestinationCount,
      'Load the explore destination list before searching',
    );

    await this.page.waitForURL(
      (url) => url.searchParams.get('q') === this.searchKeyword,
    );

    const searchBar = await this.getSearchBar();
    assert.equal(await searchBar.inputValue(), this.searchKeyword);

    await this.page.waitForFunction(
      (initialCount) => {
        const resultCount = document.querySelectorAll('main a[href^="/destination/"]').length;
        return resultCount > 0 && resultCount !== initialCount;
      },
      this.initialDestinationCount,
    );

    const resultCount = await this.getDestinationCards().count();
    assert.ok(resultCount > 0, `Expected results for "${this.searchKeyword}"`);
    assert.notEqual(
      resultCount,
      this.initialDestinationCount,
      'Expected the destination list to change after searching',
    );
  }

  async assertNoDestinationCardsDisplayed() {
    assert.ok(this.searchKeyword, 'Enter a search keyword before checking for no results');

    await this.page.waitForURL(
      (url) => url.searchParams.get('q') === this.searchKeyword,
    );

    const noResultsHeading = await this.findUniqueLocator('no-results heading', [
      { strategy: 'CSS', locator: this.page.locator('main h3') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h3') },
    ]);
    await noResultsHeading.waitFor({ state: 'visible' });

    assert.equal(
      await this.getDestinationCards().count(),
      0,
      'Expected no destination cards for the search keyword',
    );
  }

  async assertNoDestinationsFoundMessageDisplayed() {
    const noResultsHeading = await this.findUniqueLocator('no-results heading', [
      { strategy: 'CSS', locator: this.page.locator('main h3') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h3') },
    ]);
    await noResultsHeading.waitFor({ state: 'visible' });

    const message = (await noResultsHeading.innerText()).trim();
    assert.match(
      message,
      /^(?:No destinations found|Tidak ada destinasi ditemukan)$/i,
      `Unexpected no-results message: "${message}"`,
    );
  }

  async assertResetButtonDisplayed() {
    const resetButton = await this.getEmptyStateResetButton();
    assert.equal(await resetButton.isVisible(), true, 'Expected the reset button to be visible');
  }

  async getEmptyStateResetButton() {
    return this.findUniqueLocator('no-results reset button', [
      { strategy: 'ID', locator: this.page.locator('#clear-filters') },
      {
        strategy: 'CSS',
        locator: this.page.locator('main button').filter({
          hasText: /^(?:Clear Filters|Hapus Filter|Reset|Atur ulang)$/i,
        }),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main//button[normalize-space(.)="Clear Filters"'
            + ' or normalize-space(.)="Hapus Filter"'
            + ' or normalize-space(.)="Reset"'
            + ' or normalize-space(.)="Atur ulang"]',
        ),
      },
    ]);
  }

  async clickClearFiltersInEmptyState() {
    const clearFiltersButton = await this.getEmptyStateResetButton();
    await clearFiltersButton.click();
    await this.page.waitForURL(
      (url) => url.pathname === '/explore' && !url.searchParams.has('q'),
    );
  }

  async assertDestinationNamesMatchSearch() {
    assert.ok(this.searchKeyword, 'Enter a search keyword before checking destination names');

    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.ok(count > 0, `Expected destinations matching "${this.searchKeyword}"`);

    for (let index = 0; index < count; index += 1) {
      const card = cards.nth(index);
      const name = await this.findUniqueLocator(`name in search result ${index + 1}`, [
        { strategy: 'CSS', locator: card.locator('h3') },
        { strategy: 'XPath', locator: card.locator('xpath=.//h3') },
      ]);
      const destinationName = (await name.innerText()).trim();

      assert.ok(
        destinationName.toLowerCase().includes(this.searchKeyword.toLowerCase()),
        `Expected "${destinationName}" to match "${this.searchKeyword}"`,
      );
    }
  }

  async assertAutocompleteSuggestionsDisplayed() {
    assert.ok(this.searchKeyword, 'Enter a search keyword before checking autocomplete suggestions');

    const searchBar = await this.getSearchBar();
    await this.page.waitForFunction(
      (input) => input.getAttribute('aria-expanded') === 'true',
      await searchBar.elementHandle(),
    );

    const suggestionList = await this.getAutocompleteSuggestionList();
    await suggestionList.waitFor({ state: 'visible' });

    const suggestions = suggestionList.locator('[role="option"]');
    const count = await suggestions.count();
    assert.ok(count > 0, 'Expected autocomplete suggestions to be displayed');

    for (let index = 0; index < count; index += 1) {
      const title = await this.getAutocompleteSuggestionTitle(suggestions.nth(index));
      const suggestionName = (await title.innerText()).trim();

      assert.ok(
        suggestionName.toLowerCase().includes(this.searchKeyword.toLowerCase()),
        `Expected suggestion "${suggestionName}" to match "${this.searchKeyword}"`,
      );
    }
  }

  async selectAutocompleteSuggestion(name) {
    assert.ok(this.searchKeyword, 'Enter a search keyword before selecting a suggestion');
    assert.ok(
      name.toLowerCase().includes(this.searchKeyword.toLowerCase()),
      `Expected "${name}" to match "${this.searchKeyword}"`,
    );

    const suggestionList = await this.getAutocompleteSuggestionList();
    const suggestions = suggestionList.locator('[role="option"]');
    const count = await suggestions.count();
    let matchingSuggestion = null;

    for (let index = 0; index < count; index += 1) {
      const suggestion = suggestions.nth(index);
      const title = await this.getAutocompleteSuggestionTitle(suggestion);

      if ((await title.innerText()).trim() === name) {
        matchingSuggestion = suggestion;
        break;
      }
    }

    assert.ok(matchingSuggestion, `Could not find the "${name}" autocomplete suggestion`);
    this.selectedSuggestion = name;
    await matchingSuggestion.locator('button').click();
  }

  async assertSelectedSuggestionApplied() {
    assert.ok(this.selectedSuggestion, 'Select an autocomplete suggestion first');
    await this.page.waitForURL((url) => /^\/destination\/[^/]+$/.test(url.pathname));
  }

  async assertSelectedSuggestionDetailsDisplayed() {
    assert.ok(this.selectedSuggestion, 'Select an autocomplete suggestion first');

    const article = await this.findUniqueLocator('destination detail article', [
      { strategy: 'CSS', locator: this.page.locator('main article') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main/article') },
    ]);
    await article.waitFor({ state: 'visible' });

    const heading = await this.findUniqueLocator('selected destination heading', [
      { strategy: 'CSS', locator: article.locator('h1') },
      { strategy: 'XPath', locator: article.locator('xpath=.//h1') },
    ]);

    assert.equal((await heading.innerText()).trim(), this.selectedSuggestion);
  }

  async assertDestinationCardsDisplayed() {
    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.ok(count > 0, 'Expected at least one destination card');

    for (let index = 0; index < count; index += 1) {
      const card = cards.nth(index);
      assert.equal(
        await card.isVisible(),
        true,
        `Expected destination card ${index + 1} to be visible`,
      );
      assert.ok(
        (await card.getAttribute('href'))?.startsWith('/destination/'),
        `Expected destination card ${index + 1} to link to a destination`,
      );
    }
  }

  async assertDestinationDetailsDisplayed() {
    const cards = this.getDestinationCards();
    const count = await cards.count();
    assert.ok(count > 0, 'Expected destination cards to verify');

    for (let index = 0; index < count; index += 1) {
      const card = cards.nth(index);
      const name = await this.findUniqueLocator(`name in destination card ${index + 1}`, [
        { strategy: 'CSS', locator: card.locator('h3') },
        { strategy: 'XPath', locator: card.locator('xpath=.//h3') },
      ]);
      const location = await this.findUniqueLocator(`location in destination card ${index + 1}`, [
        { strategy: 'CSS', locator: card.locator('p').nth(0) },
        { strategy: 'XPath', locator: card.locator('xpath=(.//p)[1]') },
      ]);
      const category = await this.findUniqueLocator(`category in destination card ${index + 1}`, [
        { strategy: 'CSS', locator: card.locator('p').nth(1) },
        { strategy: 'XPath', locator: card.locator('xpath=(.//p)[2]') },
      ]);

      assert.ok((await name.innerText()).trim(), `Expected a name in destination card ${index + 1}`);
      assert.ok(
        (await location.innerText()).trim(),
        `Expected a location in destination card ${index + 1}`,
      );
      assert.ok(
        (await category.innerText()).trim(),
        `Expected a category in destination card ${index + 1}`,
      );
    }
  }

  async assertAvailableImagesDisplayed() {
    const cards = this.getDestinationCards();
    const count = await cards.count();
    let availableImageFound = false;

    for (let index = 0; index < count; index += 1) {
      const image = cards.nth(index).locator('img').first();
      if (await image.count() === 0) {
        continue;
      }

      const source = await image.getAttribute('src');
      const altText = await image.getAttribute('alt') || '';
      if (!source || /photo-unavailable/i.test(`${source} ${altText}`)) {
        continue;
      }

      assert.equal(
        await image.isVisible(),
        true,
        `Expected the available image in destination card ${index + 1} to be visible`,
      );
      availableImageFound = true;

      await image.scrollIntoViewIfNeeded();
      await image.evaluate((element) => element.decode());
      assert.ok(
        await image.evaluate((element) => element.naturalWidth > 0),
        `Expected the available image in destination card ${index + 1} to load`,
      );
      break;
    }

    assert.ok(availableImageFound, 'Expected at least one destination image to be available');
  }

  async getSearchBar() {
    return this.findUniqueLocator('Explore search bar', [
      { strategy: 'ID', locator: this.page.locator('#search-bar') },
      { strategy: 'CSS', locator: this.page.locator('main input[type="search"]') },
      {
        strategy: 'XPath',
        locator: this.page.locator('xpath=//main//input[@type="search"]'),
      },
    ]);
  }

  async getFilterDialog() {
    return this.findUniqueLocator('filter dialog', [
      { strategy: 'CSS', locator: this.page.locator('[role="dialog"]') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//*[@role="dialog"]') },
    ]);
  }

  async getFilterOption(optionName) {
    const dialog = await this.getFilterDialog();
    await dialog.waitFor({ state: 'visible' });

    const escapedName = optionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.findUniqueLocator(`${optionName} filter option in filter dialog`, [
      {
        strategy: 'CSS',
        locator: dialog.locator('button').filter({
          hasText: new RegExp(`${escapedName}$`),
        }),
      },
      {
        strategy: 'XPath',
        locator: dialog.locator(
          `xpath=.//button[contains(normalize-space(.), "${optionName}")]`,
        ),
      },
    ]);
  }

  async getShowPlacesButton() {
    const dialog = await this.getFilterDialog();
    return this.findUniqueLocator('Show places button', [
      {
        strategy: 'CSS',
        locator: dialog.locator('button').filter({
          hasText: /\d+\s+(?:places?|tempat)\s*$/i,
        }),
      },
      {
        strategy: 'XPath',
        locator: dialog.locator(
          'xpath=.//button[contains(normalize-space(.), " place") or contains(normalize-space(.), " tempat")]',
        ),
      },
    ]);
  }

  async getAutocompleteSuggestionList() {
    return this.findUniqueLocator('autocomplete suggestions list', [
      { strategy: 'ID', locator: this.page.locator('#search-suggestions') },
      {
        strategy: 'CSS',
        locator: this.page.locator('ul[role="listbox"][aria-label="Search suggestions"]'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//ul[@role="listbox" and @aria-label="Search suggestions"]',
        ),
      },
    ]);
  }

  async getAutocompleteSuggestionTitle(suggestion) {
    return this.findUniqueLocator('autocomplete suggestion title', [
      {
        strategy: 'CSS',
        locator: suggestion.locator('button > span > span:first-child'),
      },
      {
        strategy: 'XPath',
        locator: suggestion.locator('xpath=.//button/span/span[1]'),
      },
    ]);
  }

  async findUniqueLocator(elementName, candidates) {
    const attemptedStrategies = [];

    for (const { strategy, locator } of candidates) {
      attemptedStrategies.push(strategy);
      const count = await locator.count();

      if (count === 1) {
        return locator;
      }

      if (count > 1) {
        throw new Error(
          `The ${strategy} locator for ${elementName} matched ${count} elements; expected one`,
        );
      }
    }

    throw new Error(
      `Could not find ${elementName} with ${attemptedStrategies.join(', ')} locators`,
    );
  }
}

module.exports = { ExploreListingPage };
