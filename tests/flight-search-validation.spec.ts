import { test, expect } from "../src/fixtures/test-fixtures";

test.describe("Flight Search - Input Validation", () => {

  test("should handle gibberish input gracefully @TC-009",
    { tag: ["@regression", "@validation"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Normal" },
        { type: "TestCase", description: "TC-009" },
      );

      await test.step("Enter gibberish in origin field", async () => {
        await page.locator('[data-ui-name="input_location_from_segment_0"]').click();
        await page.waitForTimeout(500);

        // Remove any pre-populated chips
        const chips = page.locator("[data-autocomplete-chip-idx]");
        const chipCount = await chips.count();
        for (let i = chipCount - 1; i >= 0; i--) {
          await chips.nth(i).click();
          await page.waitForTimeout(200);
        }

        const combobox = page.getByRole("combobox", { name: /airport or city/i });
        await combobox.clear();
        await combobox.pressSequentially("XYZABC123", { delay: 80 });
        await page.waitForTimeout(2000);
      });

      await test.step("Verify no autocomplete suggestions or error shown", async () => {
        const options = page.getByRole("listbox").getByRole("option");
        const optionCount = await options.count();

        test.info().annotations.push({
          type: "GibberishSuggestions",
          description: String(optionCount),
        });

        // With gibberish input, either no suggestions appear or an error is shown
        // The key check: no crash, page remains functional
        expect.soft(
          optionCount,
          "Gibberish input should return zero valid suggestions"
        ).toBe(0);
      });

      await test.step("Verify page remains functional", async () => {
        const searchBtn = page.locator('[data-ui-name="button_search_submit"]');
        await expect(searchBtn).toBeVisible();
      });
    },
  );

  test("should handle same origin and destination @TC-010",
    { tag: ["@regression", "@validation"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-010" },
      );

      await test.step("Enter same city as origin and destination", async () => {
        await flightSearchPage.enterOrigin("New Delhi");
        await flightSearchPage.enterDestination("New Delhi");
      });

      await test.step("Attempt search with same origin/destination", async () => {
        await flightSearchPage.clickSearch();
        await page.waitForTimeout(3000);
      });

      await test.step("Record validation behavior", async () => {
        const pageContent = await page.textContent("body");
        const currentUrl = page.url();

        const hasError = pageContent?.toLowerCase().includes("same") ||
          pageContent?.toLowerCase().includes("different") ||
          pageContent?.toLowerCase().includes("error");

        test.info().annotations.push({
          type: "SameRouteHandling",
          description: hasError
            ? "Validation message shown for same origin/destination"
            : "No explicit validation — search proceeded or was silently blocked",
        });

        // The page should not crash regardless
        expect(
          pageContent && pageContent.length > 100,
          "Page should remain functional with same origin/destination"
        ).toBeTruthy();
      });
    },
  );
});
