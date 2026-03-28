import { Page, Locator } from "@playwright/test";

export abstract class BasePage {
  constructor(protected readonly page: Page) { }

  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState("domcontentloaded");
  }

  async dismissCookieBanner(): Promise<void> {
    try {
      const acceptButton = this.page.locator(
        'button[id="onetrust-accept-btn-handler"]'
      );
      await acceptButton.waitFor({ state: "visible", timeout: 5000 });
      await acceptButton.click();
    } catch {
    }
  }

  protected async safeClick(locator: Locator): Promise<void> {
    await locator.waitFor({ state: "visible" });
    await locator.click();
  }

  protected async safeFill(locator: Locator, text: string): Promise<void> {
    await locator.waitFor({ state: "visible" });
    await locator.clear();
    await locator.fill(text);
  }
}
