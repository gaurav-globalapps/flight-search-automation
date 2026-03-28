import { Page, Locator } from "@playwright/test";
import { BasePage } from "./base.page";
import { getDayOfMonth, getMonthYear } from "../utils/date-helpers";

export class FlightSearchPage extends BasePage {
  // --- Locators ---
  private readonly originButton: Locator;
  private readonly destinationButton: Locator;
  private readonly searchButton: Locator;
  private readonly dateField: Locator;
  private readonly passengerField: Locator;
  private readonly autocompleteInput: Locator;
  private readonly autocompleteOptions: Locator;

  constructor(page: Page) {
    super(page);
    this.originButton = page.locator(
      '[data-ui-name="input_location_from_segment_0"]'
    );
    this.destinationButton = page.locator(
      '[data-ui-name="input_location_to_segment_0"]'
    );
    this.searchButton = page.locator(
      '[data-ui-name="button_search_submit"]'
    );
    this.dateField = page.locator(
      '[data-ui-name="button_date_segment_0"]'
    );
    this.passengerField = page.locator(
      '[data-ui-name="button_occupancy"]'
    );
    this.autocompleteInput = page.getByRole("combobox", {
      name: /airport or city/i,
    });
    this.autocompleteOptions = page.getByRole("listbox").getByRole("option");
  }

  async navigate(): Promise<void> {
    await this.page.goto(
      "https://www.booking.com/flights/index.en-gb.html",
      { waitUntil: "domcontentloaded" }
    );
    await this.waitForPageLoad();
    await this.dismissCookieBanner();
    await this.dismissSignInDialog();
  }

  private async dismissSignInDialog(): Promise<void> {
    try {
      const closeButton = this.page.locator(
        'button[aria-label="Dismiss sign-in info."], button[aria-label="Dismiss sign in information."]'
      );
      await closeButton.waitFor({ state: "visible", timeout: 3000 });
      await closeButton.click();
    } catch {
      // Dialog may not appear
    }
  }

  async selectOneWay(): Promise<void> {
    const oneWayRadio = this.page.locator(
      '[data-ui-name="input_search_type_oneway"]'
    );
    await oneWayRadio.check({ force: true });
  }

  async selectRoundTrip(): Promise<void> {
    const roundTripRadio = this.page.locator(
      '[data-ui-name="input_search_type_roundtrip"]'
    );
    await roundTripRadio.check({ force: true });
  }

  async enterOrigin(city: string): Promise<void> {
    await this.originButton.click();
    await this.page.waitForTimeout(500);

    // Remove any pre-selected chip (e.g., DEL New Delhi)
    await this.removeExistingChips();

    await this.autocompleteInput.waitFor({ state: "visible", timeout: 5000 });
    await this.autocompleteInput.clear();
    // Use pressSequentially to trigger the autocomplete API via key events
    await this.autocompleteInput.pressSequentially(city, { delay: 80 });
    await this.page.waitForTimeout(1500);

    await this.selectFirstAutocompleteOption();
  }

  async enterDestination(city: string): Promise<void> {
    await this.destinationButton.click();
    await this.page.waitForTimeout(500);

    await this.autocompleteInput.waitFor({ state: "visible", timeout: 5000 });
    await this.autocompleteInput.clear();
    await this.autocompleteInput.pressSequentially(city, { delay: 80 });
    await this.page.waitForTimeout(1500);

    await this.selectFirstAutocompleteOption();
  }

  private async removeExistingChips(): Promise<void> {
    try {
      const chips = this.page.locator("[data-autocomplete-chip-idx]");
      const chipCount = await chips.count();
      for (let i = chipCount - 1; i >= 0; i--) {
        await chips.nth(i).click();
        await this.page.waitForTimeout(200);
      }
    } catch {
      // No chips to remove
    }
  }

  private async selectFirstAutocompleteOption(): Promise<void> {
    try {
      const firstOption = this.autocompleteOptions.first();
      await firstOption.waitFor({ state: "visible", timeout: 5000 });
      await firstOption.click();
    } catch {
      // Fallback: press Enter to accept typed input
      await this.autocompleteInput.press("Enter");
    }
  }

  /**
   * Navigate the calendar to the target month and click the date cell.
   * Works for both one-way and round trip calendars.
   */
  async selectDate(date: Date): Promise<void> {
    const calendarBody = this.page.locator(
      '[data-ui-name="calendar_body"]'
    );

    try {
      await calendarBody.waitFor({ state: "visible", timeout: 2000 });
    } catch {
      await this.dateField.click();
      await this.page.waitForTimeout(500);
    }

    await this.navigateToDateAndClick(date);
  }

  /**
   * Core calendar navigation: scrolls to the correct month and clicks the day.
   * Extracted so it can be reused for both departure and return date picks.
   */
  private async navigateToDateAndClick(date: Date): Promise<void> {
    const targetDay = getDayOfMonth(date);

    // Build the data-date attribute for direct click attempt
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
    const dayCell = this.page.locator(
      `[data-ui-name="calendar_cell_${dateStr}"]`
    );

    // First: try direct click if the target date is already visible
    try {
      await dayCell.waitFor({ state: "visible", timeout: 2000 });
      await dayCell.click();
      return;
    } catch {
      // Date not visible — navigate to the correct month
    }

    // Determine direction: check if we need to go forward or backward
    const calendarHeaders = this.page.locator(
      '[data-ui-name="calendar_body"] h3'
    );
    const headerTexts = await calendarHeaders.allTextContents();
    const visibleMonths = headerTexts.filter(
      (t) => t.match(/[A-Z][a-z]+ \d{4}/)
    );

    let needsBackward = false;
    if (visibleMonths.length > 0) {
      const firstVisibleMonth = new Date(visibleMonths[0] + " 1");
      const targetMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      needsBackward = targetMonth < firstVisibleMonth;
    }

    const navButtonLabel = needsBackward ? "Previous month" : "Next month";

    const maxAttempts = 12;
    for (let i = 0; i < maxAttempts; i++) {
      try {
        await dayCell.waitFor({ state: "visible", timeout: 500 });
        break;
      } catch {
        // Not yet visible, keep navigating
      }

      const navButton = this.page.locator(
        `button[aria-label="${navButtonLabel}"]`
      );
      await navButton.click();
      await this.page.waitForTimeout(300);
    }

    await dayCell.waitFor({ state: "visible", timeout: 3000 });
    await dayCell.click();
  }

  async clickSearch(): Promise<void> {
    await this.searchButton.click();
  }

  /**
   * Search flights as a ONE-WAY trip (single date).
   * Explicitly selects one-way mode first so the calendar
   * doesn't wait for a return date pick.
   */
  async searchFlights(
    origin: string,
    destination: string,
    date: Date
  ): Promise<void> {
    await this.selectOneWay();
    await this.enterOrigin(origin);
    await this.enterDestination(destination);
    await this.selectDate(date);
    await this.clickSearch();
  }

  /**
   * Search flights as a ROUND TRIP (departure + return dates).
   * Booking.com's round trip calendar stays open after the first date pick
   * and waits for a second click to set the return date.
   */
  async searchRoundTripFlights(
    origin: string,
    destination: string,
    departureDate: Date,
    returnDate: Date
  ): Promise<void> {
    await this.selectRoundTrip();
    await this.enterOrigin(origin);
    await this.enterDestination(destination);

    // Open the calendar and pick the departure date
    await this.selectDate(departureDate);

    // Calendar stays open in round trip mode — now pick the return date
    await this.page.waitForTimeout(500);
    await this.navigateToDateAndClick(returnDate);

    // Wait a moment for the calendar to close after both dates are selected
    await this.page.waitForTimeout(500);

    await this.clickSearch();
  }

  // --- Assertions on the search page ---
  async isSearchFormVisible(): Promise<boolean> {
    try {
      await this.originButton.waitFor({ state: "visible", timeout: 10000 });
      return true;
    } catch {
      return false;
    }
  }

  async isSearchButtonEnabled(): Promise<boolean> {
    return await this.searchButton.isEnabled();
  }
}
