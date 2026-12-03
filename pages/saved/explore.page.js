const assert = require('node:assert/strict');

class ExplorePage {
  constructor(page) {
    this.page = page;
    this.selectedDestinationName = null;
    this.selectedDestinationSurface = null;
  }

  async open() {
    const baseUrl = (process.env.BASE_URL || 'https://samosirgo.web.id').replace(/\/+$/, '');
    await this.page.goto(`${baseUrl}/explore`, { waitUntil: 'domcontentloaded' });
    await this.page.locator('main h1').waitFor({ state: 'visible' });
    const heading = await this.findUniqueLocator('Explore page heading', [
      { strategy: 'CSS', locator: this.page.locator('main h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h1') },
    ]);
    await heading.waitFor({ state: 'visible' });
  }

  async assertDestinationNotSaved(destinationName) {
    this.selectedDestinationName = destinationName;
    this.selectedDestinationSurface = null;
    const card = await this.getDestinationCard(destinationName);
    const saveButton = await this.findUniqueLocator(`unsaved heart button for "${destinationName}"`, [
      {
        strategy: 'CSS',
        locator: card.locator('button[aria-label="Save destination"][aria-pressed="false"]'),
      },
      {
        strategy: 'XPath',
        locator: card.locator(
          'xpath=.//button[@aria-label="Save destination" and @aria-pressed="false"]',
        ),
      },
    ]);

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

    const savedHeartButton = await this.getSavedDestinationCardHeartButton(card);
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

    const unsavedHeartButton = await this.getUnsavedDestinationCardHeartButton(card);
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
    await this.page.locator('main article h1').waitFor({ state: 'visible' });

    const heading = await this.findUniqueLocator('destination detail heading', [
      { strategy: 'CSS', locator: this.page.locator('main article h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//article//h1') },
    ]);
    await heading.waitFor({ state: 'visible' });
    assert.equal((await heading.innerText()).trim(), this.selectedDestinationName);
    await this.getDestinationHeartButton();
    this.selectedDestinationSurface = 'details';
  }

  async assertRedirectedToDestinationDetailsPage() {
    assert.ok(this.selectedDestinationName, 'Select a destination before checking navigation');
    assert.match(
      new URL(this.page.url()).pathname,
      /^\/destination\/[^/]+$/,
      'Expected to be redirected to a destination details page',
    );
    const heading = await this.findUniqueLocator('destination detail heading', [
      { strategy: 'CSS', locator: this.page.locator('main article h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//article//h1') },
    ]);
    assert.equal((await heading.innerText()).trim(), this.selectedDestinationName);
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
    const heading = await this.findUniqueLocator('destination detail heading', [
      { strategy: 'CSS', locator: this.page.locator('main article h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//article//h1') },
    ]);
    assert.equal((await heading.innerText()).trim(), this.selectedDestinationName);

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

    const unsavedHeartButton = await this.getUnsavedDestinationDetailsHeartButton();
    await unsavedHeartButton.waitFor({ state: 'visible' });
    assert.equal(await unsavedHeartButton.getAttribute('aria-pressed'), 'false');
    this.selectedDestinationSurface = 'details';
  }

  async assertSelectedDestinationHeartIsRed() {
    assert.ok(this.selectedDestinationName, 'Open a destination before checking its heart');
    let heartButton;
    if (this.selectedDestinationSurface === 'card') {
      const card = await this.getDestinationCard(this.selectedDestinationName);
      heartButton = await this.getSavedDestinationCardHeartButton(card);
    } else if (this.selectedDestinationSurface === 'details') {
      heartButton = await this.getSavedDestinationDetailsHeartButton();
    } else {
      throw new Error('Save the destination from the card or details page before checking its heart');
    }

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
    await this.page.locator('main a[href^="/destination/"]').first().waitFor({ state: 'visible' });
    const title = JSON.stringify(destinationName);
    return this.findUniqueLocator(`destination card "${destinationName}"`, [
      {
        strategy: 'CSS',
        locator: this.page.locator(
          `main a[href^="/destination/"]:has(h3:text-is(${title}))`,
        ),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          `xpath=//main//a[starts-with(@href, "/destination/")][.//h3[normalize-space(.)=${this.xpathLiteral(destinationName)}]]`,
        ),
      },
    ]);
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

    return `concat(${value.split('"').map((part) => `"${part}"`).join(', \'"\', ')})`;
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
