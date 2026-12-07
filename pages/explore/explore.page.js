const assert = require('node:assert/strict');
const { DestinationDetailsPage } = require('../destination-details/destination-details.page');

class ExplorePage {
  constructor(
    page,
    destinationSelection = {
      selectedDestinationName: null,
      selectedDestinationSurface: null,
    },
  ) {
    this.page = page;
    this.destinationSelection = destinationSelection;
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

  get selectedDestinationName() {
    return this.destinationSelection.selectedDestinationName;
  }

  set selectedDestinationName(destinationName) {
    this.destinationSelection.selectedDestinationName = destinationName;
  }

  get selectedDestinationSurface() {
    return this.destinationSelection.selectedDestinationSurface;
  }

  set selectedDestinationSurface(surface) {
    this.destinationSelection.selectedDestinationSurface = surface;
  }

  get baseUrl() {
    return (process.env.BASE_URL || 'https://samosirgo.web.id').replace(/\/+$/, '');
  }

  getDestinationCards() {
    return this.page.locator('main a[href^="/destination/"]');
  }

  async open() {
    await this.page.goto(`${this.baseUrl}/explore`, { waitUntil: 'domcontentloaded' });
    await this.page.locator('main h1').waitFor({ state: 'visible' });
    const heading = await this.findUniqueLocator('Explore page heading', [
      { strategy: 'CSS', locator: this.page.locator('main h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h1') },
    ]);
    await heading.waitFor({ state: 'visible' });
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
    const normalize = (value) => value
      .normalize('NFKC')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
    const expectedDistrict = normalize(district);

    for (let index = 0; index < count; index += 1) {
      const location = await this.findUniqueLocator(`location in destination card ${index + 1}`, [
        { strategy: 'CSS', locator: cards.nth(index).locator('p').nth(0) },
        { strategy: 'XPath', locator: cards.nth(index).locator('xpath=(.//p)[1]') },
      ]);
      const locationText = (await location.innerText()).trim();
      const locationDistricts = locationText.split('·').map(normalize);

      assert.ok(
        locationDistricts.includes(expectedDistrict),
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

    const originalState = {
      url: this.page.url(),
      historyLength: await this.page.evaluate(() => window.history.length),
      searchKeyword: this.searchKeyword,
      searchInputValue: await (await this.getSearchBar()).inputValue(),
      selectedDistrict: this.selectedDistrict,
      selectedCategory: this.selectedCategory,
      selectedDestinationName: this.selectedDestinationName,
      selectedDestinationSurface: this.selectedDestinationSurface,
    };
    let verificationPage;

    try {
      verificationPage = await this.page.context().newPage();
      const destinationDetailsPage = new DestinationDetailsPage(verificationPage);

      for (const destinationPath of destinationPaths) {
        await verificationPage.goto(new URL(destinationPath, this.baseUrl).toString(), {
          waitUntil: 'domcontentloaded',
        });
        await destinationDetailsPage.assertDestinationBelongsToCategory(
          destinationPath,
          category,
        );
      }
    } finally {
      if (verificationPage && !verificationPage.isClosed()) {
        await verificationPage.close();
      }

      assert.equal(
        this.page.url(),
        originalState.url,
        'Expected category verification to preserve the Explore URL',
      );
      assert.equal(
        await this.page.evaluate(() => window.history.length),
        originalState.historyLength,
        'Expected category verification to preserve Explore browser history',
      );
      assert.equal(this.searchKeyword, originalState.searchKeyword);
      assert.equal(
        await (await this.getSearchBar()).inputValue(),
        originalState.searchInputValue,
        'Expected category verification to preserve the Explore search query',
      );
      assert.equal(this.selectedDistrict, originalState.selectedDistrict);
      assert.equal(this.selectedCategory, originalState.selectedCategory);
      assert.equal(this.selectedDestinationName, originalState.selectedDestinationName);
      assert.equal(this.selectedDestinationSurface, originalState.selectedDestinationSurface);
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

  async assertDestinationNotSaved(destinationName) {
    this.selectedDestinationName = destinationName;
    this.selectedDestinationSurface = null;
    const card = await this.getDestinationCard(destinationName);
    const saveButton = await this.getUnsavedDestinationCardHeartButton(card);

    assert.equal(
      await saveButton.getAttribute('aria-pressed'),
      'false',
      `Expected "${destinationName}" to be unsaved before the test`,
    );
  }

  async ensureDestinationIsSaved(destinationName) {
    this.selectedDestinationName = destinationName;
    const card = await this.getDestinationCard(destinationName);
    const heartButton = await this.getDestinationCardHeartButton(card);
    const pressed = await heartButton.getAttribute('aria-pressed');

    if (pressed === 'false') {
      await heartButton.click();
    } else {
      assert.equal(
        pressed,
        'true',
        `Expected "${destinationName}" to have a valid saved-state heart button`,
      );
    }

    const savedHeartButton = card.locator(
      'button[aria-label="Remove from saved"][aria-pressed="true"]',
    );
    await savedHeartButton.waitFor({ state: 'visible' });
    assert.equal(await savedHeartButton.getAttribute('aria-pressed'), 'true');
    assert.equal(
      new URL(this.page.url()).pathname,
      '/explore',
      'Expected saving the destination during setup to keep the user on Explore',
    );
    this.selectedDestinationSurface = 'card';
  }

  async saveDestinationFromCard(destinationName) {
    this.assertSelectedDestination(destinationName);
    const card = await this.getDestinationCard(destinationName);
    const heartButton = await this.getDestinationCardHeartButton(card);
    assert.equal(
      await heartButton.getAttribute('aria-pressed'),
      'false',
      `Expected "${destinationName}" to be unsaved before clicking its card heart`,
    );
    await heartButton.click();
    const savedHeartButton = card.locator(
      'button[aria-label="Remove from saved"][aria-pressed="true"]',
    );
    await savedHeartButton.waitFor({ state: 'visible' });
    assert.equal(
      await savedHeartButton.getAttribute('aria-pressed'),
      'true',
      `Expected "${destinationName}" to be saved after clicking its card heart`,
    );
    this.selectedDestinationSurface = 'card';
    assert.equal(
      new URL(this.page.url()).pathname,
      '/explore',
      'Expected the card heart click to keep the user on Explore',
    );
  }

  async unsaveDestinationFromCard(destinationName) {
    this.assertSelectedDestination(destinationName);
    assert.equal(
      this.selectedDestinationSurface,
      'card',
      'Save the destination on its Explore card before removing it',
    );
    const card = await this.getDestinationCard(destinationName);
    const savedHeartButton = await this.getSavedDestinationCardHeartButton(card);
    assert.equal(
      await savedHeartButton.getAttribute('aria-pressed'),
      'true',
      `Expected "${destinationName}" to be saved before clicking its card heart`,
    );
    await savedHeartButton.click();

    const unsavedHeartButton = card.locator(
      'button[aria-label="Save destination"][aria-pressed="false"]',
    );
    await unsavedHeartButton.waitFor({ state: 'visible' });
    assert.equal(await unsavedHeartButton.getAttribute('aria-pressed'), 'false');
    this.selectedDestinationSurface = 'card';
  }

  async openDestinationDetailsPage(destinationName) {
    this.assertSelectedDestination(destinationName);
    const card = await this.getDestinationCard(destinationName);
    await card.waitFor({ state: 'visible' });
    await card.click();
    await this.page.waitForURL((url) => /\/destination\/[^/]+$/.test(url.pathname));
    this.selectedDestinationSurface = 'details';
  }

  async assertSelectedDestinationCardHeartIsRed() {
    assert.ok(this.selectedDestinationName, 'Open a destination before checking its heart');
    assert.equal(
      this.selectedDestinationSurface,
      'card',
      'Save the destination from its Explore card before checking its heart',
    );
    const card = await this.getDestinationCard(this.selectedDestinationName);
    const heartButton = await this.getSavedDestinationCardHeartButton(card);
    await this.assertHeartIsRed(heartButton);
  }

  async assertHeartIsRed(heartButton) {
    await heartButton.waitFor({ state: 'visible' });

    const heart = await this.findUniqueLocator('saved destination heart icon', [
      { strategy: 'CSS', locator: heartButton.locator('svg') },
      { strategy: 'XPath', locator: heartButton.locator('xpath=.//svg') },
    ]);
    const heartClass = await heart.getAttribute('class');
    assert.ok(heartClass?.includes('fill-rose-500'), 'Expected the saved heart to use the red fill style');
    assert.ok(heartClass?.includes('text-rose-500'), 'Expected the saved heart to use the red text style');
    const fillColor = await heart.evaluate((element) => getComputedStyle(element).fill);
    assert.notEqual(fillColor, 'none', 'Expected the saved heart to have a visible fill color');
  }

  async assertSelectedDestinationCardHeartIsUnsaved() {
    assert.ok(this.selectedDestinationName, 'Select a destination before checking its heart');
    assert.equal(
      this.selectedDestinationSurface,
      'card',
      'Remove the destination from its Explore card before checking its heart',
    );
    const card = await this.getDestinationCard(this.selectedDestinationName);
    const heartButton = await this.getUnsavedDestinationCardHeartButton(card);
    await heartButton.waitFor({ state: 'visible' });
    assert.equal(await heartButton.getAttribute('aria-label'), 'Save destination');
    assert.equal(await heartButton.getAttribute('aria-pressed'), 'false');

    const heart = await this.findUniqueLocator('unsaved destination heart icon', [
      { strategy: 'CSS', locator: heartButton.locator('svg') },
      { strategy: 'XPath', locator: heartButton.locator('xpath=.//svg') },
    ]);
    const heartClass = await heart.getAttribute('class');
    assert.ok(heartClass?.includes('text-slate-600'), 'Expected the unsaved heart to use its neutral style');
    assert.ok(
      !heartClass?.includes('fill-rose-500'),
      'Expected the unsaved heart to have no red fill',
    );
    assert.equal(
      await heart.evaluate((element) => getComputedStyle(element).fill),
      'none',
      'Expected the unsaved heart icon to have no fill',
    );
  }

  async getDestinationCardHeartButton(card) {
    return this.findUniqueLocator('destination card heart button', [
      {
        strategy: 'CSS',
        locator: card.locator(
          'button[aria-label="Save destination"], button[aria-label="Remove from saved"]',
        ),
      },
      {
        strategy: 'XPath',
        locator: card.locator(
          'xpath=.//button[@aria-label="Save destination" or @aria-label="Remove from saved"]',
        ),
      },
    ]);
  }

  async getSavedDestinationCardHeartButton(card) {
    return this.findUniqueLocator('saved destination card heart button', [
      {
        strategy: 'CSS',
        locator: card.locator(
          'button[aria-label="Remove from saved"][aria-pressed="true"]',
        ),
      },
      {
        strategy: 'XPath',
        locator: card.locator(
          'xpath=.//button[@aria-label="Remove from saved" and @aria-pressed="true"]',
        ),
      },
    ]);
  }

  async getUnsavedDestinationCardHeartButton(card) {
    return this.findUniqueLocator('unsaved destination card heart button', [
      {
        strategy: 'CSS',
        locator: card.locator(
          'button[aria-label="Save destination"][aria-pressed="false"]',
        ),
      },
      {
        strategy: 'XPath',
        locator: card.locator(
          'xpath=.//button[@aria-label="Save destination" and @aria-pressed="false"]',
        ),
      },
    ]);
  }

  async getDestinationCard(destinationName) {
    await this.getDestinationCards().first().waitFor({ state: 'visible' });
    const destinationCard = this.getDestinationCards().filter({
      has: this.page.getByRole('heading', { name: destinationName, exact: true }),
    });
    return this.findUniqueLocator(`destination card "${destinationName}"`, [
      {
        strategy: 'role',
        locator: destinationCard,
      },
    ]);
  }

  assertSelectedDestination(destinationName) {
    assert.equal(
      this.selectedDestinationName,
      destinationName,
      'The selected destination must match the destination from the unsaved-state precondition',
    );
  }

  xpathLiteral(value) {
    if (!value.includes('"')) {
      return `"${value}"`;
    }

    if (!value.includes("'")) {
      return `'${value}'`;
    }

    return `concat(${value.split('"').map((part) => `"${part}"`).join(`, '"', `)})`;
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
      (keyword) => {
        const cards = [...document.querySelectorAll('main a[href^="/destination/"]')];
        const normalizedKeyword = keyword.toLowerCase();
        return cards.length > 0 && cards.every((card) => {
          const name = card.querySelector('h3')?.textContent?.trim().toLowerCase();
          return Boolean(name && name.includes(normalizedKeyword));
        });
      },
      this.searchKeyword,
    );

    const resultCount = await this.getDestinationCards().count();
    assert.ok(resultCount > 0, `Expected results for "${this.searchKeyword}"`);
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
        { strategy: 'role', locator: card.getByRole('heading', { level: 3 }) },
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
        { strategy: 'role', locator: card.getByRole('heading', { level: 3 }) },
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

    for (let index = 0; index < count; index += 1) {
      const images = cards.nth(index).locator('img');
      const imageCount = await images.count();

      for (let imageIndex = 0; imageIndex < imageCount; imageIndex += 1) {
        const image = images.nth(imageIndex);
        const source = await image.getAttribute('src');
        const imagePath = source ? new URL(source, this.baseUrl).pathname : null;

        if (imagePath === '/images/photo-unavailable.svg') {
          continue;
        }

        assert.ok(
          source,
          `Expected image ${imageIndex + 1} in destination card ${index + 1} to have a source`,
        );
        assert.equal(
          await image.isVisible(),
          true,
          `Expected available image ${imageIndex + 1} in destination card ${index + 1} to be visible`,
        );

        await image.scrollIntoViewIfNeeded();
        const imageHandle = await image.elementHandle();
        await this.page.waitForFunction((element) => element.complete, imageHandle);
        assert.ok(
          await image.evaluate((element) => element.naturalWidth > 0),
          `Expected available image ${imageIndex + 1} in destination card ${index + 1} `
            + `to load from "${source}"`,
        );
      }
    }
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

module.exports = { ExplorePage };
