const fs = require('node:fs/promises');
const path = require('node:path');
const { After, Before, Status, setDefaultTimeout } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const { ExplorePage } = require('../pages/explore/explore.page');
const { DestinationDetailsPage } = require('../pages/destination-details/destination-details.page');
const { HomePage } = require('../pages/home/home.page');
const { ProfilePage } = require('../pages/profile/profile.page');
const { SavedPage } = require('../pages/saved/saved.page');

setDefaultTimeout(30_000);

function getArtifactName(scenarioName, testCaseStartedId) {
  const safeName = scenarioName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const safeId = testCaseStartedId.replace(/[^a-zA-Z0-9_-]/g, '');

  return `${safeName || 'scenario'}-${safeId}`;
}

function logDiagnosticError(action, error) {
  console.error(`[test diagnostics] ${action} failed:`, error);
}

Before(async function () {
  const { headless = false, trace = false } = this.parameters || {};

  this.browser = await chromium.launch({ headless });
  this.context = await this.browser.newContext();
  if (trace) {
    await this.context.tracing.start({
      screenshots: true,
      snapshots: true,
      sources: true,
    });
    this.tracingStarted = true;
  }
  this.page = await this.context.newPage();
  const destinationSelection = {
    selectedDestinationName: null,
    selectedDestinationSurface: null,
  };
  this.explorePage = new ExplorePage(this.page, destinationSelection);
  this.destinationDetailsPage = new DestinationDetailsPage(this.page, destinationSelection);
  this.homePage = new HomePage(this.page);
  this.profilePage = new ProfilePage(this.page);
  this.savedPage = new SavedPage(this.page);
});

After(async function ({ pickle, result, testCaseStartedId }) {
  const failed = result?.status === Status.FAILED;
  const artifactName = getArtifactName(pickle.name, testCaseStartedId);
  const resultsDirectory = path.resolve(__dirname, '..', 'test-results');

  if (failed && this.page && !this.page.isClosed()) {
    try {
      const screenshotsDirectory = path.join(resultsDirectory, 'screenshots');
      await fs.mkdir(screenshotsDirectory, { recursive: true });
      const screenshotName = `${artifactName}.png`;
      const screenshotPath = path.join(screenshotsDirectory, screenshotName);
      const screenshot = await this.page.screenshot({ path: screenshotPath });
      await this.attach(screenshot, {
        mediaType: 'image/png',
        fileName: screenshotName,
      });
    } catch (error) {
      logDiagnosticError(`screenshot for "${pickle.name}"`, error);
    }
  }

  if (this.tracingStarted && this.context) {
    try {
      if (failed) {
        const tracesDirectory = path.join(resultsDirectory, 'traces');
        await fs.mkdir(tracesDirectory, { recursive: true });
        const traceName = `${artifactName}.zip`;
        const tracePath = path.join(tracesDirectory, traceName);
        await this.context.tracing.stop({ path: tracePath });
        const trace = await fs.readFile(tracePath);
        await this.attach(trace, {
          mediaType: 'application/zip',
          fileName: traceName,
        });
      } else {
        await this.context.tracing.stop();
      }
      this.tracingStarted = false;
    } catch (error) {
      logDiagnosticError(`trace for "${pickle.name}"`, error);
    }
  }

  let cleanupError;
  try {
    if (this.context) {
      await this.context.close();
    }
  } catch (error) {
    cleanupError = error;
    logDiagnosticError(`context cleanup for "${pickle.name}"`, error);
  } finally {
    try {
      if (this.browser) {
        await this.browser.close();
      }
    } catch (error) {
      cleanupError = cleanupError || error;
      logDiagnosticError(`browser cleanup for "${pickle.name}"`, error);
    }
  }

  if (cleanupError && !failed) {
    throw cleanupError;
  }
});
