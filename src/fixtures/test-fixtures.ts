import { test as base } from "@playwright/test";
import { FlightSearchPage } from "../pages/flight-search.page";
import { FlightResultsPage } from "../pages/flight-results.page";

/**
 * Custom test fixtures that provide page objects to all tests.
 * This follows Playwright best practice of extending the base test
 * with reusable fixtures rather than instantiating page objects in each test.
 */
type FlightSearchFixtures = {
  flightSearchPage: FlightSearchPage;
  flightResultsPage: FlightResultsPage;
};

export const test = base.extend<FlightSearchFixtures>({
  flightSearchPage: async ({ page }, use) => {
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
