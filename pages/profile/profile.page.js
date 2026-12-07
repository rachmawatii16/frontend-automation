const assert = require('node:assert/strict');

const LANGUAGE_CONTENT = {
  English: {
    htmlLang: 'en',
    text: [
      'Profile',
      'Your preferences — stored on this device, no account needed.',
      'Language',
      'Preferences',
      'Location',
      'Off — used only for distance features',
      'Enable',
      'Clear saved places',
      'About',
    ],
  },
  Indonesia: {
    htmlLang: 'id',
    text: [
      'Profil',
      'Preferensi Anda — tersimpan di perangkat ini, tanpa perlu akun.',
      'Bahasa',
      'Preferensi',
      'Lokasi',
      'Mati — hanya dipakai untuk fitur jarak',
      'Aktifkan',
      'Hapus tempat tersimpan',
      'Tentang',
    ],
  },
};

class ProfilePage {
  constructor(page) {
    this.page = page;
  }

  async open() {
    const baseUrl = (process.env.BASE_URL || 'https://samosirgo.web.id').replace(/\/+$/, '');
    await this.page.goto(`${baseUrl}/profile`);
    await this.page.locator('main h1').waitFor();
  }

  async selectLanguage(language) {
    const languageContent = this.getLanguageContent(language);
    const buttonName = language === 'Indonesia' ? 'Indonesia' : 'English';
    const button = await this.findLanguageButton(language, buttonName);
    await button.click();
    await this.page.waitForFunction(
      ({ expectedLanguage }) => document.documentElement.lang === expectedLanguage,
      { expectedLanguage: languageContent.htmlLang },
    );
  }

  async assertLanguageButtonSelected(language) {
    const buttonName = language === 'Indonesia' ? 'Indonesia' : 'English';
    const button = await this.findLanguageButton(language, buttonName);

    await this.page.waitForFunction(
      (expectedButtonName) => {
        const selectedButton = [...document.querySelectorAll('main button[aria-pressed]')].find(
          (element) => element.textContent.trim() === expectedButtonName
            && element.getAttribute('aria-pressed') === 'true',
        );
        if (!selectedButton) {
          return false;
        }

        const channels = getComputedStyle(selectedButton).backgroundColor.match(
          /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/,
        );
        return Boolean(channels && Number(channels[2]) > Number(channels[1])
          && Number(channels[2]) > Number(channels[3]));
      },
      buttonName,
      { timeout: 5000 },
    );

    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    const backgroundColor = await button.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const colorChannels = backgroundColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    assert.ok(colorChannels, `Expected an RGB selected background, received "${backgroundColor}"`);
    const [, red, green, blue] = colorChannels.map(Number);
    assert.ok(
      green > red && green > blue,
      `${buttonName} should use the site's selected green background; received "${backgroundColor}"`,
    );
  }

  async assertContentLanguage(language) {
    const languageContent = this.getLanguageContent(language);
    assert.equal(await this.page.locator('html').getAttribute('lang'), languageContent.htmlLang);

    for (const text of languageContent.text) {
      const exactText = this.page.locator('main').getByText(text, { exact: true });
      await exactText.waitFor({ state: 'visible' });
      assert.equal(
        await exactText.count(),
        1,
        `Expected profile content to contain exactly one visible "${text}" label`,
      );
      assert.equal(await exactText.isVisible(), true, `Expected "${text}" to be visible`);
    }
  }

  async findLanguageButton(language, buttonName) {
    const escapedName = buttonName.replace(/'/g, "\\'");
    const selectors = [
      `#language-${language.toLowerCase()}`,
      `main button[aria-pressed]`,
      `//main//button[normalize-space(.)='${escapedName}']`,
    ];

    for (const selector of selectors) {
      const locator = selector.startsWith('//')
        ? this.page.locator(`xpath=${selector}`)
        : this.page.locator(selector);
      const matchingButton = selector === 'main button[aria-pressed]'
        ? locator.filter({ hasText: new RegExp(`^${buttonName}$`) })
        : locator;

      if (await matchingButton.count() === 1) {
        return matchingButton;
      }
    }

    throw new Error(`Could not find a unique ${buttonName} language button`);
  }

  getLanguageContent(language) {
    const content = LANGUAGE_CONTENT[language];
    if (!content) {
      throw new Error(`Unsupported profile language: ${language}`);
    }
    return content;
  }
}

module.exports = { ProfilePage };
