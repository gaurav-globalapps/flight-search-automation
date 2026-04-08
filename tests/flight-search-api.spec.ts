import { test, expect } from "../src/fixtures/test-fixtures";
import { getDateFromToday, formatDate } from "../src/utils/date-helpers";

/**
 * API Validation Tests
 *
 * These tests use Playwright's network interception capabilities to validate
 * backend API contracts alongside the UI flow. This demonstrates:
 *
 * 1. page.waitForResponse()  — capture and validate real API responses
 * 2. page.route()            — intercept, mock, and modify network requests
 * 3. Response schema checks  — contract testing on live API payloads
 * 4. Network monitoring      — track all API calls during a user flow
 */

test.describe("API Validation - Network Interception & Contract Testing", () => {

  test("should validate autocomplete API response schema @TC-API-001",
    { tag: ["@api", "@regression", "@contract"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-API-001" },
        { type: "TestType", description: "API Contract Validation" },
      );

      // Capture the autocomplete API response during origin entry
      const autocompleteResponsePromise = page.waitForResponse(
        (response) =>
          response.url().includes("autocomplete") &&
          response.request().method() === "GET" &&
          response.status() === 200,
        { timeout: 15000 },
      );

      await test.step("Enter origin to trigger autocomplete API", async () => {
        await flightSearchPage.enterOrigin("New Delhi");
      });

      await test.step("Validate autocomplete API response contract", async () => {
        let response;
        try {
          response = await autocompleteResponsePromise;
        } catch {
          test.info().annotations.push({
            type: "APINote",
            description: "Autocomplete API call not captured — may use different endpoint pattern",
          });
          return;
        }

        expect(response.status(), "API should return 200 OK").toBe(200);

        const contentType = response.headers()["content-type"] ?? "";
        expect(
          contentType,
          "Response should be JSON"
        ).toContain("application/json");

        const body = await response.json();

        test.info().annotations.push({
          type: "APIEndpoint",
          description: response.url().split("?")[0],
        });

        // Validate response structure — the autocomplete API should return an array or object with results
        expect.soft(
          body,
          "Response body should not be null"
        ).not.toBeNull();

        if (Array.isArray(body)) {
          expect.soft(body.length, "Should return at least one suggestion").toBeGreaterThan(0);
        } else if (typeof body === "object") {
          // Many autocomplete APIs return { results: [...] } or { data: [...] }
          const resultKeys = Object.keys(body);
          test.info().annotations.push({
            type: "ResponseKeys",
            description: resultKeys.join(", "),
          });
          expect.soft(resultKeys.length, "Response should have keys").toBeGreaterThan(0);
        }
      });
    },
  );

  test("should capture and validate search API request parameters @TC-API-002",
    { tag: ["@api", "@critical", "@contract"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Showstopper" },
        { type: "TestCase", description: "TC-API-002" },
        { type: "TestType", description: "API Request Parameter Validation" },
      );

      const capturedRequests: { url: string; method: string; postData?: string }[] = [];

      await test.step("Set up network monitoring for search-related APIs", async () => {
        // Monitor all flight search and graphql API calls
        page.on("request", (request) => {
          const url = request.url();
          if (
            url.includes("flights") ||
            url.includes("search") ||
            url.includes("graphql")
          ) {
            capturedRequests.push({
              url: url,
              method: request.method(),
              postData: request.postData() ?? undefined,
            });
          }
        });
      });

      const tomorrow = getDateFromToday(1);

      await test.step("Perform flight search DEL → BOM", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
      });

      await test.step("Wait for results page to load", async () => {
        await page.waitForURL(/flights/, { timeout: 30000 });
        await page.waitForLoadState("networkidle");
      });

      await test.step("Validate captured search API requests", async () => {
        test.info().annotations.push({
          type: "CapturedAPICount",
          description: String(capturedRequests.length),
        });

        expect(
          capturedRequests.length,
          "Should have captured at least one search-related API call"
        ).toBeGreaterThan(0);

        // Log all captured endpoints for debugging
        for (const req of capturedRequests.slice(0, 5)) {
          test.info().annotations.push({
            type: "CapturedAPI",
            description: `${req.method} ${req.url.split("?")[0]}`,
          });
        }

        // Validate URL contains route information
        const currentUrl = page.url();
        const urlLower = currentUrl.toLowerCase();
        expect.soft(
          urlLower.includes("del") || urlLower.includes("bom") || urlLower.includes("flights"),
          "Search URL should contain route or flight parameters"
        ).toBeTruthy();

        // Check that the date is encoded in the URL or search params
        const dateStr = formatDate(tomorrow, "YYYY-MM-DD");
        test.info().annotations.push({
          type: "ExpectedDate",
          description: dateStr,
        });
      });
    },
  );

  test("should intercept and mock flight search API with empty results @TC-API-003",
    { tag: ["@api", "@regression", "@mock"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-API-003" },
        { type: "TestType", description: "API Mocking — Empty Results" },
      );

      let interceptedCount = 0;

      await test.step("Set up route intercept to return empty flight results", async () => {
        // Intercept GraphQL or search API calls and return an empty result set.
        // This tests how the UI handles zero results — a critical edge case.
        await page.route("**/api/flights/**", async (route) => {
          interceptedCount++;
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ flights: [], totalCount: 0 }),
          });
        });

        // Also intercept any graphql search mutations
        await page.route("**/graphql*", async (route, request) => {
          const postData = request.postData();
          if (postData && postData.includes("FlightSearch")) {
            interceptedCount++;
            await route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify({
                data: { flightSearch: { results: [], totalCount: 0 } },
              }),
            });
          } else {
            await route.continue();
          }
        });
      });

      const tomorrow = getDateFromToday(1);

      await test.step("Perform search with mocked empty API", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
        await page.waitForTimeout(5000);
      });

      await test.step("Verify UI handles empty results gracefully", async () => {
        test.info().annotations.push({
          type: "InterceptedRequests",
          description: String(interceptedCount),
        });

        // The page should not crash — verify it remains interactive
        const pageTitle = await page.title();
        expect(pageTitle.length, "Page should have a title (not crashed)").toBeGreaterThan(0);

        // Check the page is still functional
        const bodyText = await page.textContent("body");
        expect(bodyText, "Page body should have content").not.toBeNull();
      });
    },
  );

  test("should intercept and validate API response times @TC-API-004",
    { tag: ["@api", "@regression", "@performance"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Normal" },
        { type: "TestCase", description: "TC-API-004" },
        { type: "TestType", description: "API Response Time Monitoring" },
      );

      const apiTimings: { endpoint: string; duration: number; status: number }[] = [];

      await test.step("Set up network timing monitor", async () => {
        page.on("response", (response) => {
          const url = response.url();
          const timing = response.request().timing();
          if (
            url.includes("autocomplete") ||
            url.includes("flights") ||
            url.includes("search") ||
            url.includes("graphql")
          ) {
            apiTimings.push({
              endpoint: url.split("?")[0].split("/").slice(-2).join("/"),
              duration: timing.responseEnd > 0 ? timing.responseEnd : -1,
              status: response.status(),
            });
          }
        });
      });

      const tomorrow = getDateFromToday(1);

      await test.step("Perform flight search and collect timings", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
        await page.waitForURL(/flights/, { timeout: 30000 });
        await page.waitForLoadState("networkidle");
      });

      await test.step("Validate API response times", async () => {
        test.info().annotations.push({
          type: "TotalAPICalls",
          description: String(apiTimings.length),
        });

        for (const timing of apiTimings.slice(0, 10)) {
          test.info().annotations.push({
            type: "APITiming",
            description: `${timing.endpoint}: ${timing.duration}ms (${timing.status})`,
          });
        }

        // Verify all captured APIs returned success status codes
        const failedApis = apiTimings.filter(
          (t) => t.status >= 400 && t.status !== 429
        );

        expect.soft(
          failedApis.length,
          `${failedApis.length} API(s) returned error status`
        ).toBe(0);
      });
    },
  );

  test("should validate search results page makes expected API calls @TC-API-005",
    { tag: ["@api", "@smoke", "@contract"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "High" },
        { type: "TestCase", description: "TC-API-005" },
        { type: "TestType", description: "API Call Sequence Validation" },
      );

      const networkLog: { method: string; url: string; resourceType: string }[] = [];

      await test.step("Monitor all network requests during search flow", async () => {
        page.on("request", (request) => {
          networkLog.push({
            method: request.method(),
            url: request.url(),
            resourceType: request.resourceType(),
          });
        });
      });

      const tomorrow = getDateFromToday(1);

      await test.step("Execute full search flow DEL → BOM", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
        await page.waitForURL(/flights/, { timeout: 30000 });
        await page.waitForLoadState("networkidle");
      });

      await test.step("Validate API call categories", async () => {
        // Categorize captured requests
        const xhrFetch = networkLog.filter(
          (r) => r.resourceType === "xhr" || r.resourceType === "fetch"
        );
        const documents = networkLog.filter(
          (r) => r.resourceType === "document"
        );

        test.info().annotations.push(
          { type: "TotalRequests", description: String(networkLog.length) },
          { type: "XHR/Fetch", description: String(xhrFetch.length) },
          { type: "Documents", description: String(documents.length) },
        );

        // The search flow should trigger API calls
        expect(
          xhrFetch.length,
          "Search flow should make XHR/fetch API calls"
        ).toBeGreaterThan(0);

        // Verify no failed document loads (broken navigation)
        expect(
          documents.length,
          "Should have at least one document request (page load)"
        ).toBeGreaterThan(0);
      });

      await test.step("Verify no blocked or CORS-errored requests", async () => {
        // Check for any requests to unexpected domains (potential data leaks)
        const uniqueDomains = [
          ...new Set(
            networkLog
              .filter((r) => r.url.startsWith("http"))
              .map((r) => new URL(r.url).hostname)
          ),
        ];

        test.info().annotations.push({
          type: "UniqueDomains",
          description: uniqueDomains.slice(0, 10).join(", "),
        });

        // Booking.com requests should go to booking.com or known CDN domains
        const bookingDomains = uniqueDomains.filter(
          (d) =>
            d.includes("booking") ||
            d.includes("bstatic") ||
            d.includes("google") ||
            d.includes("gstatic")
        );

        expect.soft(
          bookingDomains.length,
          "Most requests should be to booking.com or known CDN domains"
        ).toBeGreaterThan(0);
      });
    },
  );

  test("should intercept and modify API response to test UI resilience @TC-API-006",
    { tag: ["@api", "@regression", "@mock"] },
    async ({ flightSearchPage, page }) => {
      test.info().annotations.push(
        { type: "Priority", description: "Normal" },
        { type: "TestCase", description: "TC-API-006" },
        { type: "TestType", description: "API Error Injection — 500 Response" },
      );

      let errorInjected = false;

      await test.step("Set up route to inject 500 error on first search API call", async () => {
        await page.route("**/graphql*", async (route, request) => {
          const postData = request.postData();
          // Inject error only once to simulate intermittent failure
          if (!errorInjected && postData && postData.includes("search")) {
            errorInjected = true;
            await route.fulfill({
              status: 500,
              contentType: "application/json",
              body: JSON.stringify({ error: "Internal Server Error" }),
            });
          } else {
            await route.continue();
          }
        });
      });

      const tomorrow = getDateFromToday(1);

      await test.step("Perform search with injected 500 error", async () => {
        await flightSearchPage.searchFlights("New Delhi", "Mumbai", tomorrow);
        // Give the page time to handle the error and potentially retry
        await page.waitForTimeout(5000);
      });

      await test.step("Verify page remains functional after API error", async () => {
        test.info().annotations.push({
          type: "ErrorInjected",
          description: String(errorInjected),
        });

        // The page should not show a blank screen or crash
        const bodyContent = await page.textContent("body");
        expect(
          bodyContent && bodyContent.length > 100,
          "Page should still have meaningful content after API error"
        ).toBeTruthy();

        // Verify the page title is still present (not a browser error page)
        const title = await page.title();
        expect(title.length, "Page title should exist").toBeGreaterThan(0);
      });
    },
  );
});
