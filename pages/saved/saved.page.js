const assert = require('node:assert/strict');

class SavedPage {
  constructor(page) {
    this.page = page;
    this.selectedDestinationName = null;
  }

  async openDirect() {
    const baseUrl = (process.env.BASE_URL || 'https://samosirgo.web.id').replace(/\/+$/, '');
    await this.page.goto(`${baseUrl}/saved`, { waitUntil: 'domcontentloaded' });
    await this.page.locator('main h1').waitFor({ state: 'visible' });
  }

  async open() {
    const savedLink = await this.findUniqueLocator('Saved page navigation link', [
      {
        strategy: 'CSS',
        locator: this.page.locator('nav[aria-label="Main navigation"] a[href="/saved"]:visible'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//nav[@aria-label="Main navigation"]//a[@href="/saved"]',
        ),
      },
    ]);
    await savedLink.click();
    await this.page.waitForURL((url) => url.pathname === '/saved');
    await this.page.locator('main h1').waitFor({ state: 'visible' });
    const heading = await this.findUniqueLocator('Saved page heading', [
      { strategy: 'CSS', locator: this.page.locator('main h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h1') },
    ]);
    await heading.waitFor({ state: 'visible' });
  }

  async assertSavedPageDisplayed() {
    assert.equal(
      new URL(this.page.url()).pathname,
      '/saved',
      'Expected the Saved page URL',
    );
    const heading = await this.findUniqueLocator('Saved page heading', [
      { strategy: 'CSS', locator: this.page.locator('main h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h1') },
    ]);
    await heading.waitFor({ state: 'visible' });
    assert.ok(
      (await heading.innerText()).trim(),
      'Expected the Saved page heading to be visible and non-empty',
    );
  }

  async assertNoSavedDestinations() {
    assert.equal(
      new URL(this.page.url()).pathname,
      '/saved',
      'Expected to check the empty state on the Saved page',
    );
    await this.page.waitForFunction(() => {
      const main = document.querySelector('main');
      return [...(main?.querySelectorAll('h3') || [])].some(
        (heading) => !heading.closest('a[href^="/destination/"]')
          && window.getComputedStyle(heading).visibility !== 'hidden'
          && heading.getClientRects().length > 0,
      );
    });
    assert.equal(
      await this.page.locator('main a[href^="/destination/"]').count(),
      0,
      'Expected no saved destination cards',
    );
  }

  async assertEmptyStateMessageDisplayed(message) {
    const emptyStateMessage = await this.findUniqueLocator(
      `empty-state message "${message}"`,
      [
        {
          strategy: 'CSS',
          locator: this.page.locator(`main h3:text-is(${JSON.stringify(message)})`),
        },
        {
          strategy: 'XPath',
          locator: this.page.locator(
            `xpath=//main//h3[normalize-space(.)=${this.xpathLiteral(message)}]`,
          ),
        },
      ],
    );
    await emptyStateMessage.waitFor({ state: 'visible' });
    assert.equal((await emptyStateMessage.innerText()).trim(), message);
  }

  async assertBrowseDestinationsButtonDisplayed(buttonLabel) {
    const browseLink = await this.findUniqueLocator(
      'Browse Destinations call-to-action',
      [
        { strategy: 'CSS', locator: this.page.locator('main a[href="/explore"]') },
        {
          strategy: 'XPath',
          locator: this.page.locator('xpath=//main//a[@href="/explore"]'),
        },
      ],
    );
    await browseLink.waitFor({ state: 'visible' });
    assert.match(
      (await browseLink.innerText()).trim(),
      new RegExp(`^${buttonLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      `Expected the Browse Destinations button to be labeled "${buttonLabel}"`,
    );
  }

  async assertDestinationVisible(destinationName) {
    assert.ok(destinationName, 'Save a destination before checking the saved page');

    await this.page.locator('main a[href^="/destination/"]').first().waitFor({ state: 'visible' });
    const title = JSON.stringify(destinationName);
    const destinationCard = await this.findUniqueLocator(`saved destination "${destinationName}"`, [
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
    await destinationCard.waitFor({ state: 'visible' });

    const destinationHeading = await this.findUniqueLocator(
      `heading for saved destination "${destinationName}"`,
      [
        { strategy: 'CSS', locator: destinationCard.locator('h3') },
        { strategy: 'XPath', locator: destinationCard.locator('xpath=.//h3') },
      ],
    );
    assert.equal((await destinationHeading.innerText()).trim(), destinationName);
  }

  async unsaveDestinationFromCard(destinationName) {
    this.selectedDestinationName = destinationName;
    const card = await this.getDestinationCard(destinationName);
    const heartButton = await this.findUniqueLocator(
      `saved heart button for "${destinationName}"`,
      [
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
      ],
    );
    assert.equal(await heartButton.getAttribute('aria-pressed'), 'true');
    await heartButton.click();
    await card.waitFor({ state: 'hidden' });
  }

  async assertDestinationNotVisible(destinationName) {
    assert.ok(destinationName, 'Select a destination before checking the Saved page');

    await this.page.waitForFunction((name) => {
      const main = document.querySelector('main');
      if (!main) {
        return false;
      }

      const cards = [...main.querySelectorAll('a[href^="/destination/"]')];
      const emptyStateVisible = [...main.querySelectorAll('h3')].some(
        (heading) => !heading.closest('a[href^="/destination/"]')
          && window.getComputedStyle(heading).visibility !== 'hidden'
          && heading.getClientRects().length > 0,
      );
      return emptyStateVisible
        || (cards.length > 0
          && cards.every((card) => card.querySelector('h3')?.textContent?.trim())
          && !cards.some((card) => card.querySelector('h3')?.textContent?.trim() === name));
    }, destinationName);

    const title = JSON.stringify(destinationName);
    const destinationByCss = this.page.locator(
      `main a[href^="/destination/"]:has(h3:text-is(${title}))`,
    );
    let count = await destinationByCss.count();

    if (count === 0) {
      const destinationByXPath = this.page.locator(
        `xpath=//main//a[starts-with(@href, "/destination/")][.//h3[normalize-space(.)=${this.xpathLiteral(destinationName)}]]`,
      );
      count = await destinationByXPath.count();
    }

    assert.equal(
      count,
      0,
      `Expected "${destinationName}" not to appear on the Saved page after unsaving it`,
    );
  }

  async getDestinationCard(destinationName) {
    await this.page.locator('main a[href^="/destination/"]').first().waitFor({ state: 'visible' });
    const title = JSON.stringify(destinationName);
    return this.findUniqueLocator(`saved destination "${destinationName}"`, [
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

module.exports = { SavedPage };
