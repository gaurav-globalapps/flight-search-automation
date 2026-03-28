import { test as base } from "@playwright/test";
import { FlightSearchPage } from "../pages/flight-search.page";
import { FlightResultsPage } from "../pages/flight-results.page";

/**
 * Custom test fixtures that provide page objects to all tests.
 * This follows Playwright best practice of extending the base test
 * with reusable fixtures rather than instantiating page objects in each test.
 *
 * Includes stealth script injection to avoid bot detection on Booking.com.
 */
type FlightSearchFixtures = {
  flightSearchPage: FlightSearchPage;
  flightResultsPage: FlightResultsPage;
};

/**
 * Stealth script injected via addInitScript to mask automation fingerprints.
 * This runs in the browser context before any page script executes.
 */
const STEALTH_SCRIPT = `
  // 1. Hide navigator.webdriver
  Object.defineProperty(navigator, 'webdriver', {
    get: () => undefined,
  });

  // 2. Spoof chrome.runtime to mimic a real Chrome extension environment
  if (!window.chrome) {
    window.chrome = {};
  }
  if (!window.chrome.runtime) {
    window.chrome.runtime = {
      connect: function() {},
      sendMessage: function() {},
    };
  }

  // 3. Spoof navigator.plugins (headless Chrome has an empty plugin array)
  Object.defineProperty(navigator, 'plugins', {
    get: () => [
      { name: 'Chrome PDF Plugin', filename: 'internal-pdf-viewer' },
      { name: 'Chrome PDF Viewer', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai' },
      { name: 'Native Client', filename: 'internal-nacl-plugin' },
    ],
  });

  // 4. Spoof navigator.languages
  Object.defineProperty(navigator, 'languages', {
    get: () => ['en-GB', 'en-US', 'en'],
  });

  // 5. Override permissions query to report 'prompt' for notifications
  const originalQuery = window.navigator.permissions?.query?.bind(window.navigator.permissions);
  if (originalQuery) {
    window.navigator.permissions.query = (parameters) => {
      if (parameters.name === 'notifications') {
        return Promise.resolve({ state: Notification.permission });
      }
      return originalQuery(parameters);
    };
  }

  // 6. Remove ChromeDriver-injected properties (cdc_ variables)
  for (const key of Object.keys(window)) {
    if (/^cdc_/.test(key)) {
      delete window[key];
    }
  }
`;

export const test = base.extend<FlightSearchFixtures>({
  flightSearchPage: async ({ page }, use) => {
    // Inject stealth scripts before any navigation
    await page.addInitScript(STEALTH_SCRIPT);

    const searchPage = new FlightSearchPage(page);
    await searchPage.navigate();
    await use(searchPage);
  },

  flightResultsPage: async ({ page }, use) => {
    const resultsPage = new FlightResultsPage(page);
    await use(resultsPage);
  },
});

export { expect } from "@playwright/test";
