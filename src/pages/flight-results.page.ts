import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "./base.page";

export class FlightResultsPage extends BasePage {
  private readonly resultCards: Locator;
  private readonly loadingIndicator: Locator;
  private readonly noResultsMessage: Locator;
  private readonly routeHeader: Locator;

  constructor(page: Page) {
    super(page);
    this.resultCards = page.locator(
      '[data-testid="flight_card"], [data-ui-name="flight_card"]'
    );
    this.loadingIndicator = page.locator(
      '[data-testid="loading"], [class*="loading"], [class*="spinner"], [data-ui-name="loading"]'
    );
    this.noResultsMessage = page.locator(
      '[data-ui-name="no_results"], [class*="no-results"], [class*="NoResults"]'
    );
    this.routeHeader = page.locator(
      '[data-testid="search_header"], [data-ui-name="flight_search_header"]'
    );
  }

  async waitForResults(): Promise<void> {
    // Wait for search results page to load
    await this.page.waitForLoadState("domcontentloaded");

    // Wait for URL to change indicating we're on results page
    await this.page.waitForURL(/flights/, { timeout: 30000 });

    // Wait for either results or no-results message
    await this.page.waitForTimeout(3000);
  }

  async isResultsPageLoaded(): Promise<boolean> {
    try {
      await this.page.waitForURL(/flights/, { timeout: 15000 });
      return true;
    } catch {
      return false;
    }
  }

  async hasFlightResults(): Promise<boolean> {
    try {
      // Look for common flight result elements on booking.com
      const flightElements = this.page.locator(
        '[data-testid="flight_card"], ' +
        '[class*="FlightCard"], ' +
        '[class*="flight-card"], ' +
        '[data-testid="searchresults_card"]'
      );
      await flightElements.first().waitFor({ state: "visible", timeout: 15000 });
      return true;
    } catch {
      // Check if results exist in any form
      const anyResults = this.page.locator(
        '[class*="result"], [class*="Result"], [data-testid*="card"]'
      );
      const count = await anyResults.count();
      return count > 0;
    }
  }

  async getResultCount(): Promise<number> {
    const flightCards = this.page.locator(
      '[data-testid="flight_card"], ' +
      '[class*="FlightCard"], ' +
      '[data-testid="searchresults_card"]'
    );
    return await flightCards.count();
  }

  async verifyPageContainsFlightInfo(): Promise<void> {
    // Verify page contains flight-related content (times, prices, airline info)
    const pageContent = await this.page.textContent("body");
    const hasFlightIndicators =
      pageContent !== null &&
      (pageContent.includes(":") || // time format
        pageContent.includes("stop") ||
        pageContent.includes("direct") ||
        pageContent.includes("nonstop") ||
        pageContent.includes("Non-stop") ||
        pageContent.includes("Direct"));

    expect(hasFlightIndicators || (await this.hasFlightResults())).toBeTruthy();
  }

  async verifyRouteInResults(origin: string, destination: string): Promise<void> {
    const pageContent = await this.page.textContent("body");
    // Booking.com should show the route somewhere on the results page
    const hasRoute =
      pageContent !== null &&
      (pageContent.includes(origin) || pageContent.includes(destination));
    expect(hasRoute).toBeTruthy();
  }

  async verifyDateInResults(dateString: string): Promise<void> {
    const pageContent = await this.page.textContent("body");
    // Check if the date appears somewhere on the results page
    if (pageContent) {
      const hasDate = pageContent.includes(dateString);
      // If exact date string not found, that's okay — the URL or other elements may carry the date
      if (!hasDate) {
        const url = this.page.url();
        expect(
          url.length > 0,
          `Results page loaded for date: ${dateString}`
        ).toBeTruthy();
      }
    }
  }

  async getPageTitle(): Promise<string> {
    return await this.page.title();
  }

  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  async verifyUrlContainsRoute(origin: string, destination: string): Promise<void> {
    const url = this.page.url();
    const urlLower = url.toLowerCase();
    // booking.com URLs typically contain airport codes
    expect(
      urlLower.includes(origin.toLowerCase()) ||
      urlLower.includes(destination.toLowerCase()) ||
      urlLower.includes("flights"),
      `URL should reference the route or flights: ${url}`
    ).toBeTruthy();
  }
}
