# Flight Search Automation - Playwright + TypeScript

End-to-end test automation framework for the Booking.com flight search feature, built with **Playwright** and **TypeScript**.

## Project Structure

```
flight-search-automation/
├── src/
│   ├── pages/                  # Page Object Model classes
│   │   ├── base.page.ts        # Base page with shared utilities
│   │   ├── flight-search.page.ts   # Flight search page interactions
│   │   └── flight-results.page.ts  # Search results page assertions
│   ├── fixtures/
│   │   └── test-fixtures.ts    # Custom Playwright fixtures
│   ├── data/
│   │   └── test-data.ts        # Test data (routes, dates, edge cases)
│   └── utils/
│       └── date-helpers.ts     # Date formatting utilities
├── tests/
│   ├── flight-search.spec.ts           # Core search functionality tests
│   ├── flight-search-ui.spec.ts        # UI/UX and form element tests
│   └── flight-search-validation.spec.ts # Input validation & edge cases
├── playwright.config.ts        # Playwright configuration
├── tsconfig.json               # TypeScript configuration
└── package.json
```

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| Playwright | Browser automation & testing framework |
| TypeScript | Type-safe test development |
| Page Object Model | Design pattern for maintainable tests |
| Custom Fixtures | Reusable page object injection |
| HTML Reporter | Built-in test reporting |

## Prerequisites

- **Node.js** >= 18.x
- **npm** >= 9.x

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Install browser binaries
npm run install:browsers
```

## Running Tests

```bash
# Run all tests (Chromium only - default)
npm test

# Run all tests across all browsers (Chromium, Firefox, Mobile Chrome)
npm run test:all

# Run in headed mode (see the browser)
npm run test:headed

# Run in debug mode (Playwright Inspector)
npm run test:debug

# Run with Playwright UI (interactive)
npm run test:ui

# Run specific test suites
npm run test:search         # Core search functionality
npm run test:validation     # Input validation & edge cases
npm run test:ui-tests       # UI/UX tests
```

## Test Reports

```bash
# Open HTML report after running tests
npm run report
```

Reports are generated in `playwright-report/` directory. Screenshots on failure and traces on retry are automatically captured.

## Design Decisions

### Page Object Model (POM)
Each page is encapsulated in a class with:
- **Locators** defined as private properties (single source of truth)
- **Actions** as public methods (reusable across tests)
- **Assertions** where they logically belong (on the results page)

### Custom Fixtures
Tests use `test.extend()` to inject page objects. This is the Playwright-recommended approach over `beforeEach` instantiation because:
- Page objects are lazily created only when used
- Fixture teardown is automatic
- Tests declare dependencies explicitly

### Data-Driven Testing
Flight routes and dates are defined in `src/data/test-data.ts` and iterated over in tests. Dates are dynamically calculated relative to today so tests never go stale.

### Resilient Selectors
Locators prioritize `data-ui-name` and `data-testid` attributes (stable, testing-oriented). Fallbacks to CSS class patterns are used where necessary.

## Test Coverage

| Area | Tests | Key Scenarios |
|------|-------|---------------|
| Core Search | 6 | DEL→BOM with multiple dates, different routes, route verification |
| UI/UX | 4 | Form elements, autocomplete, date picker, responsive design |
| Validation | 4 | Invalid input, XSS sanitization, same origin/dest, API errors |

## Assumptions

- Booking.com flight search page is publicly accessible
- DOM attributes (`data-ui-name`) remain stable; if they change, locators in page objects need updating
- Tests run sequentially (`workers: 1`) to avoid rate limiting from the live site
- Network conditions are normal (broadband speed)
