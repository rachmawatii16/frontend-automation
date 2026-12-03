const assert = require('node:assert/strict');

class HomePage {
  constructor(page) {
    this.page = page;
  }

  get baseUrl() {
    return (process.env.BASE_URL || 'https://samosirgo.web.id').replace(/\/+$/, '');
  }

  async assertInternetConnection() {
    const response = await this.page.context().request.get(`${this.baseUrl}/`);
    assert.ok(
      response.ok(),
      `Expected ${this.baseUrl} to be reachable, received HTTP ${response.status()}`,
    );
  }

  async open() {
    await this.page.goto(`${this.baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await this.page.locator('main').waitFor({ state: 'visible' });
  }

  async assertMainContentVisible() {
    assert.equal(await this.page.locator('main').isVisible(), true, 'Expected home page content to be visible');
  }

  async assertHomePageDisplayed() {
    assert.equal(new URL(this.page.url()).pathname, '/', 'Expected the home page URL');
    await this.assertMainContentVisible();
  }

  async assertProductNameVisible() {
    const heading = await this.findUniqueLocator('home page heading', [
      { strategy: 'ID', locator: this.page.locator('#home-heading') },
      { strategy: 'CSS', locator: this.page.locator('main h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h1') },
    ]);
    assert.equal(await heading.isVisible(), true, 'Expected the home page heading to be visible');

    const productName = await this.findUniqueLocator('home page product name', [
      {
        strategy: 'CSS',
        locator: this.page.locator('a[aria-label="Explore Samosir — home"]'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator('xpath=//a[@aria-label="Explore Samosir — home"]'),
      },
    ]);

    assert.equal(await productName.isVisible(), true, 'Expected the product name to be visible');
    assert.equal(
      (await productName.innerText()).replace(/\s+/g, ' ').trim(),
      'Explore Samosir',
    );
  }

  async assertTaglineVisible() {
    const tagline = await this.findUniqueLocator('home page tagline', [
      { strategy: 'CSS', locator: this.page.locator('main #home-heading + p') },
      {
        strategy: 'XPath',
        locator: this.page.locator('xpath=//main//h1/following-sibling::p[1]'),
      },
    ]);

    assert.equal(await tagline.isVisible(), true, 'Expected the home page tagline to be visible');
    assert.ok((await tagline.innerText()).trim(), 'Expected the home page tagline to have text');
  }

  async assertExploreCtaVisible() {
    const exploreCta = await this.getExploreCta();

    assert.equal(await exploreCta.isVisible(), true, 'Expected the explore CTA to be visible');
    assert.ok((await exploreCta.innerText()).trim(), 'Expected the explore CTA to have a label');
  }

  async clickExploreCta() {
    const exploreCta = await this.getExploreCta();
    assert.equal(await exploreCta.isVisible(), true, 'Expected the explore CTA to be visible before clicking');
    await exploreCta.click();
  }

  async clickMapCta() {
    const mapCta = await this.getMapCta();
    assert.equal(await mapCta.isVisible(), true, 'Expected the map CTA to be visible before clicking');
    await mapCta.click();
  }

  async assertExplorePageDisplayed() {
    await this.page.waitForURL((url) => url.pathname === '/explore');
    await this.page.locator('main h1').waitFor({ state: 'visible' });
    const heading = await this.findUniqueLocator('explore page heading', [
      { strategy: 'CSS', locator: this.page.locator('main h1') },
      { strategy: 'XPath', locator: this.page.locator('xpath=//main//h1') },
    ]);

    await heading.waitFor({ state: 'visible' });
  }

  async assertMapPageDisplayed() {
    await this.page.waitForURL((url) => url.pathname === '/map');
    const map = await this.findUniqueLocator('map page content', [
      {
        strategy: 'CSS',
        locator: this.page.locator('main [aria-label="Map of destinations around Samosir"]'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main//*[@aria-label="Map of destinations around Samosir"]',
        ),
      },
    ]);

    await map.waitFor({ state: 'visible' });
  }

  async assertPathname(path) {
    assert.equal(new URL(this.page.url()).pathname, path);
  }

  async getExploreCta() {
    return this.findUniqueLocator('home page explore CTA', [
      {
        strategy: 'CSS',
        locator: this.page.locator('main #home-heading ~ div a[href="/explore"]'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main//h1[@id="home-heading"]/following-sibling::div//a[@href="/explore"]',
        ),
      },
    ]);
  }

  async getMapCta() {
    return this.findUniqueLocator('home page map CTA', [
      {
        strategy: 'CSS',
        locator: this.page.locator('main #home-heading ~ div a[href="/map"]'),
      },
      {
        strategy: 'XPath',
        locator: this.page.locator(
          'xpath=//main//h1[@id="home-heading"]/following-sibling::div//a[@href="/map"]',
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

module.exports = { HomePage };