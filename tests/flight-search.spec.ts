import { test, expect } from "../src/fixtures/test-fixtures";
import { flightRoutes } from "../src/data/test-data";
import { getDateFromToday, formatDate } from "../src/utils/date-helpers";

test.describe("Flight Search - Core Functionality", () => {
  test("should search flights from DEL to BOM with tomorrow's date @smoke @critical @TC-001",
    { tag: ["@smoke", "@critical", "@search"] },
    async ({ flightSearchPage, flightResultsPage }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Showstopper" },
        { type: "TestCase", description: "TC-001" },
      );

      const tomorrow = getDateFromToday(1);

      await test.step("Search for flights DEL → BOM", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
      });

      await test.step("Verify results page loaded", async () => {
        await flightResultsPage.waitForResults();
        const isLoaded = await flightResultsPage.isResultsPageLoaded();
        expect(isLoaded, "Results page should load after search").toBeTruthy();
      });

      test.info().annotations.push({
        type: "SearchDate",
        description: formatDate(tomorrow, "YYYY-MM-DD"),
      });
    },
  );

  test("should search flights from DEL to BOM with a date 1 week out @TC-003",
    { tag: ["@regression", "@search"] },
    async ({ flightSearchPage, flightResultsPage }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-003" },
      );

      const nextWeek = getDateFromToday(7);

      await test.step("Search for flights 1 week from now", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", nextWeek);
      });

      await test.step("Verify results page loaded", async () => {
        await flightResultsPage.waitForResults();
        const isLoaded = await flightResultsPage.isResultsPageLoaded();
        expect(isLoaded, "Results page should load for future date").toBeTruthy();
      });
    },
  );

  test("should display correct route info on results page @TC-005",
    { tag: ["@critical", "@search", "@data-integrity"] },
    async ({ flightSearchPage, flightResultsPage }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Showstopper" },
        { type: "TestCase", description: "TC-005" },
      );

      const tomorrow = getDateFromToday(1);

      await test.step("Search for DEL → BOM flights", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
        await flightResultsPage.waitForResults();
      });

      await test.step("Verify route details appear on results page", async () => {
        await flightResultsPage.verifyRouteInResults("Delhi", "Mumbai");
      });

      await test.step("Verify URL references the flight route", async () => {
        await flightResultsPage.verifyUrlContainsRoute("DEL", "BOM");
      });
    },
  );

  for (const route of flightRoutes) {
    test(`should return results for ${route.description}`,
      { tag: ["@regression", "@search", "@data-driven"] },
      async ({ flightSearchPage, flightResultsPage }) => {
        test.info().annotations.push(
          { type: "Priority", description: "High" },
          { type: "Route", description: `${route.originAirport} → ${route.destinationAirport}` },
          { type: "Date", description: formatDate(route.date, "YYYY-MM-DD") },
        );

        await test.step(`Enter origin: ${route.origin}`, async () => {
          await flightSearchPage.enterOrigin(route.origin);
        });

        await test.step(`Enter destination: ${route.destination}`, async () => {
          await flightSearchPage.enterDestination(route.destination);
        });

        await test.step("Select travel date and search", async () => {
          await flightSearchPage.selectDate(route.date);
          await flightSearchPage.clickSearch();
        });

        await test.step("Verify results loaded", async () => {
          await flightResultsPage.waitForResults();
          const isLoaded = await flightResultsPage.isResultsPageLoaded();
          expect(isLoaded, `Results should load for: ${route.description}`).toBeTruthy();
        });
      },
    );
  }
});

test.describe("Flight Search - Different Route", () => {
  test("should search flights for BLR to CCU @TC-006",
    { tag: ["@regression", "@search"] },
    async ({ flightSearchPage, flightResultsPage }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-006" },
      );

      const tomorrow = getDateFromToday(1);

      await test.step("Search BLR → CCU", async () => {
        await flightSearchPage.searchFlights("Bangalore", "Kolkata", tomorrow);
      });

      await test.step("Verify results loaded for alternate route", async () => {
        await flightResultsPage.waitForResults();
        const isLoaded = await flightResultsPage.isResultsPageLoaded();
        expect(isLoaded, "Results page should load for BLR-CCU route").toBeTruthy();
      });
    },
  );
});
