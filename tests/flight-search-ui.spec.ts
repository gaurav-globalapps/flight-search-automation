import { test, expect } from "../src/fixtures/test-fixtures";

test.describe("Flight Search - UI & Form Elements", () => {

  test("should display all search form elements @TC-004",
    { tag: ["@smoke", "@critical", "@ui"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Showstopper" },
        { type: "TestCase", description: "TC-004" },
      );

      await test.step("Verify origin field is visible", async () => {
        const origin = page.locator('[data-ui-name="input_location_from_segment_0"]');
        await expect(origin).toBeVisible();
      });

      await test.step("Verify destination field is visible", async () => {
        const destination = page.locator('[data-ui-name="input_location_to_segment_0"]');
        await expect(destination).toBeVisible();
      });

      await test.step("Verify date field is visible", async () => {
        const dateField = page.locator('[data-ui-name="button_date_segment_0"]');
        await expect(dateField).toBeVisible();
      });

      await test.step("Verify search button is visible and enabled", async () => {
        const searchBtn = page.locator('[data-ui-name="button_search_submit"]');
        await expect(searchBtn).toBeVisible();
        await expect(searchBtn).toBeEnabled();
      });

      await test.step("Verify trip type options are available", async () => {
        const roundTrip = page.locator('[data-ui-name="input_search_type_roundtrip"]');
        const oneWay = page.locator('[data-ui-name="input_search_type_oneway"]');
        await expect(roundTrip).toBeAttached();
        await expect(oneWay).toBeAttached();
      });
    },
  );

  test("should display autocomplete combobox and accept input @TC-016",
    { tag: ["@regression", "@ui", "@autocomplete"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-016" },
      );

      await test.step("Click destination field to open popover", async () => {
        await page.locator('[data-ui-name="input_location_to_segment_0"]').click();
        await page.waitForTimeout(500);
      });

      await test.step("Verify autocomplete combobox input appears", async () => {
        const combobox = page.getByRole("combobox", { name: /airport or city/i });
        await expect(combobox).toBeVisible();
      });

      await test.step("Type city name and verify input is accepted", async () => {
        const combobox = page.getByRole("combobox", { name: /airport or city/i });
        await combobox.pressSequentially("Mumbai", { delay: 100 });
        await expect(combobox).toHaveValue("Mumbai");
      });

      await test.step("Record autocomplete suggestion availability", async () => {
        // Note: Booking.com autocomplete API may not return suggestions in headless
        // mode due to bot detection. Full autocomplete flow is verified in TC-001.
        await page.waitForTimeout(2000);
        const options = page.getByRole("listbox").getByRole("option");
        const optionCount = await options.count();

        test.info().annotations.push({
          type: "SuggestionsAvailable",
          description: optionCount > 0
            ? `Yes — ${optionCount} suggestions returned`
            : "No — autocomplete API did not return suggestions (expected in headless mode)",
        });
      });
    },
  );

  test("should open date picker when clicking date field @TC-017",
    { tag: ["@regression", "@ui", "@datepicker"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-017" },
      );

      await test.step("Click date field", async () => {
        const dateField = page.locator('[data-ui-name="button_date_segment_0"]');
        await dateField.click();
        await page.waitForTimeout(500);
      });

      await test.step("Verify calendar body appears", async () => {
        const calendar = page.locator('[data-ui-name="calendar_body"]');
        await expect(calendar).toBeVisible();
      });

      await test.step("Verify calendar has navigation buttons", async () => {
        const nextMonth = page.locator('button[aria-label="Next month"]');
        await expect(nextMonth).toBeVisible();
      });

      await test.step("Verify calendar shows month headers", async () => {
        const headers = page.locator('[data-ui-name="calendar_body"] h3');
        const count = await headers.count();
        expect(count, "Calendar should display at least one month").toBeGreaterThan(0);
      });
    },
  );

  test("should be able to select One Way trip type @TC-020",
    { tag: ["@regression", "@ui", "@trip-type"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Normal" },
        { type: "TestCase", description: "TC-020" },
      );

      await test.step("Select one-way trip type", async () => {
        await flightSearchPage.selectOneWay();
      });

      await test.step("Verify one-way is selected", async () => {
        const oneWay = page.locator('[data-ui-name="input_search_type_oneway"]');
        await expect(oneWay).toBeChecked();
      });

      await test.step("Select round trip type", async () => {
        await flightSearchPage.selectRoundTrip();
      });

      await test.step("Verify round trip is selected", async () => {
        const roundTrip = page.locator('[data-ui-name="input_search_type_roundtrip"]');
        await expect(roundTrip).toBeChecked();
      });
    },
  );
});
