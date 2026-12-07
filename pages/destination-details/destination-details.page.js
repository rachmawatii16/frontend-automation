const assert = require('node:assert/strict');

class DestinationDetailsPage {
  constructor(
    page,
    destinationSelection = {
      selectedDestinationName: null,
      selectedDestinationSurface: null,
    },
  ) {
    this.page = page;
    this.destinationSelection = destinationSelection;
  }

  get selectedDestinationName() {
    return this.destinationSelection.selectedDestinationName;
  }

  get selectedDestinationSurface() {
    return this.destinationSelection.selectedDestinationSurface;
  }

  set selectedDestinationSurface(surface) {
    this.destinationSelection.selectedDestinationSurface = surface;
  }

  async assertRedirectedToDestinationDetailsPage() {
    assert.ok(this.selectedDestinationName, 'Select a destination before checking navigation');
    assert.match(
      new URL(this.page.url()).pathname,
      /^\/destination\/[^/]+$/,
      'Expected to be redirected to a destination details page',
    );
    await this.page.locator('main article h1').waitFor({ state: 'visible' });
    const heading = await this.findUniqueLocator('destination detail heading', [
      { strategy: 'CSS', locator: this.page.locator('main article h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//article//h1') },
    ]);
    assert.equal((await heading.innerText()).trim(), this.selectedDestinationName);
    await this.getDestinationHeartButton();
  }

  async assertSelectedSuggestionDetailsDisplayed(destinationName) {
    assert.ok(destinationName, 'Select an autocomplete suggestion first');

    const article = await this.findUniqueLocator('destination detail article', [
      { strategy: 'CSS', locator: this.page.locator('main article') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main/article') },
    ]);
    await article.waitFor({ state: 'visible' });

    const heading = await this.findUniqueLocator('selected destination heading', [
      { strategy: 'CSS', locator: article.locator('h1') },
      { strategy: 'XPath', locator: article.locator('xpath=.//h1') },
    ]);

    assert.equal((await heading.innerText()).trim(), destinationName);
  }

  async assertDestinationBelongsToCategory(destinationPath, category) {
    const expectedPath = new URL(destinationPath, this.page.url()).pathname;
    const actualPath = new URL(this.page.url()).pathname;
    assert.equal(
      actualPath,
      expectedPath,
      `Expected destination details for "${destinationPath}" while checking category "${category}"`,
    );

    const heading = this.page.getByRole('heading', { level: 1 });
    await heading.waitFor({ state: 'visible' });
    const destinationName = (await heading.innerText()).trim();
    const categoryLabelLocator = this.page.locator('main article h1 ~ p');
    await categoryLabelLocator.waitFor({ state: 'visible' });

    const categoryLabel = await this.findUniqueLocator(
      `complete category list for "${destinationName}"`,
      [
        { strategy: 'CSS', locator: categoryLabelLocator },
        {
          strategy: 'XPath',
          locator: this.page.locator('xpath=//main/article//h1/following-sibling::p[1]'),
        },
      ],
    );
    const categoryText = (await categoryLabel.innerText()).trim();
    const categories = categoryText
      .split('•')
      .map((label) => label.trim().replace(/^.*?\s+/, '').toLowerCase());

    assert.ok(
      categories.includes(category.toLowerCase()),
      `Destination "${destinationName}" (${destinationPath}) was expected to include `
        + `category "${category}", but its complete categories were `
        + `[${categories.join(', ')}] (displayed as "${categoryText}")`,
    );
  }

  async assertDestinationDetailsPageDisplayed() {
    assert.ok(this.selectedDestinationName, 'Select a destination before checking its details');
    assert.equal(
      this.selectedDestinationSurface,
      'details',
      'Open the selected destination card before checking its details page',
    );
    assert.match(
      new URL(this.page.url()).pathname,
      /^\/destination\/[^/]+$/,
      'Expected the selected destination details page to be displayed',
    );
    await this.page.locator('main article h1').waitFor({ state: 'visible' });
    const heading = await this.findUniqueLocator('destination detail heading', [
      { strategy: 'CSS', locator: this.page.locator('main article h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//article//h1') },
    ]);
    assert.equal((await heading.innerText()).trim(), this.selectedDestinationName);

    await this.page.locator(
      'main article > div.relative > div.relative button[aria-label="Remove from saved"][aria-pressed="true"]',
    ).waitFor({ state: 'visible' });
    const heartButton = await this.getSavedDestinationDetailsHeartButton();
    assert.equal(
      await heartButton.getAttribute('aria-pressed'),
      'true',
      `Expected "${this.selectedDestinationName}" to be saved on its details page`,
    );
  }

  async clickDestinationDetailsHeartButton() {
    assert.ok(this.selectedDestinationName, 'Open a destination before saving it');
    assert.equal(
      this.selectedDestinationSurface,
      'details',
      'Open the destination details page before clicking its heart button',
    );
    const heartButton = await this.getDestinationHeartButton();
    assert.equal(
      await heartButton.getAttribute('aria-pressed'),
      'false',
      `Expected "${this.selectedDestinationName}" to be unsaved before clicking its heart`,
    );
    await heartButton.click();
    const savedHeartButton = this.page.locator(
      'main article > div.relative > div.relative button[aria-label="Remove from saved"][aria-pressed="true"]',
    );
    await savedHeartButton.waitFor({ state: 'visible' });
    assert.equal(
      await savedHeartButton.getAttribute('aria-pressed'),
      'true',
      `Expected "${this.selectedDestinationName}" to be saved after clicking its details heart`,
    );
    this.selectedDestinationSurface = 'details';
  }

  async unsaveDestinationFromDetailsPage() {
    assert.ok(this.selectedDestinationName, 'Open a destination before unsaving it');
    assert.equal(
      this.selectedDestinationSurface,
      'details',
      'Open the destination details page before clicking its heart button',
    );
    const savedHeartButton = await this.getSavedDestinationDetailsHeartButton();
    assert.equal(
      await savedHeartButton.getAttribute('aria-pressed'),
      'true',
      `Expected "${this.selectedDestinationName}" to be saved before clicking its details heart`,
    );
    await savedHeartButton.click();

    const unsavedHeartButton = this.page.locator(
      'main article > div.relative > div.relative button[aria-label="Save destination"][aria-pressed="false"]',
    );
    await unsavedHeartButton.waitFor({ state: 'visible' });
    assert.equal(await unsavedHeartButton.getAttribute('aria-pressed'), 'false');
    this.selectedDestinationSurface = 'details';
  }

  async assertSelectedDestinationHeartIsRed() {
    assert.ok(this.selectedDestinationName, 'Open a destination before checking its heart');
    assert.equal(
      this.selectedDestinationSurface,
      'details',
      'Save the destination from its details page before checking its heart',
    );
    const heartButton = await this.getSavedDestinationDetailsHeartButton();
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

  async assertSelectedDestinationDetailsHeartIsUnsaved() {
    assert.ok(this.selectedDestinationName, 'Open a destination before checking its heart');
    assert.equal(
      this.selectedDestinationSurface,
      'details',
      'Remove the destination from its details page before checking its heart',
    );
    const heartButton = await this.getUnsavedDestinationDetailsHeartButton();
    await heartButton.waitFor({ state: 'visible' });
    assert.equal(await heartButton.getAttribute('aria-label'), 'Save destination');
    assert.equal(await heartButton.getAttribute('aria-pressed'), 'false');

    const heart = await this.findUniqueLocator('unsaved destination details heart icon', [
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

  async getSavedDestinationDetailsHeartButton() {
    return this.findUniqueLocator('saved destination details heart button', [
      {
        strategy: 'CSS',
        locator: this.page.locator(
          'main article > div.relative > div.relative button[aria-label="Remove from saved"][aria-pressed="true"]',
        ),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main/article/div[contains(concat(" ", normalize-space(@class), " "), " relative ")]/div[contains(concat(" ", normalize-space(@class), " "), " relative ")]//button[@aria-label="Remove from saved" and @aria-pressed="true"]',
        ),
      },
    ]);
  }

  async getDestinationHeartButton() {
    return this.findUniqueLocator('destination heart button', [
      {
        strategy: 'CSS',
        locator: this.page.locator(
          'main article > div.relative > div.relative button[aria-label="Save destination"], main article > div.relative > div.relative button[aria-label="Remove from saved"]',
        ),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main/article/div[contains(concat(" ", normalize-space(@class), " "), " relative ")]/div[contains(concat(" ", normalize-space(@class), " "), " relative ")]//button[@aria-label="Save destination" or @aria-label="Remove from saved"]',
        ),
      },
    ]);
  }

  async getUnsavedDestinationDetailsHeartButton() {
    return this.findUniqueLocator('unsaved destination details heart button', [
      {
        strategy: 'CSS',
        locator: this.page.locator(
          'main article > div.relative > div.relative button[aria-label="Save destination"][aria-pressed="false"]',
        ),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main/article/div[contains(concat(" ", normalize-space(@class), " "), " relative ")]/div[contains(concat(" ", normalize-space(@class), " "), " relative ")]//button[@aria-label="Save destination" and @aria-pressed="false"]',
        ),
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

module.exports = { DestinationDetailsPage };
