// Base Page Object Model - Shared functionality across all pages
const { expect } = require('@playwright/test');

class BasePage {
  constructor(page) {
    this.page = page;
    this.baseURL = 'http://localhost:5173';
  }

  /**
   * Navigate to a specific route
   * @param {string} path - URL path to navigate to
   */
  async goto(path) {
    try {
      await this.page.goto(`${this.baseURL}${path}`);
      await this.waitForPageLoad();
    } catch (e) {
      if (!e.message.includes('interrupted')) throw e;
    }
  }

  /**
   * Wait for page to fully load
   */
  async waitForPageLoad() {
    try {
      await this.page.waitForLoadState('domcontentloaded', { timeout: 10000 });
      // Networkidle is often flaky in dev mode with HMR
      await this.page.waitForLoadState('load', { timeout: 10000 });
    } catch (e) {
      // Ignore timeout during load state wait
    }
  }

  /**
   * Wait for element to be visible
   * @param {string} selector - Element selector
   * @param {number} timeout - Timeout in milliseconds
   */
  async waitForElement(selector, options = 10000) {
    const timeout = typeof options === 'number' ? options : (options?.timeout || 10000);
    await expect(this.page.locator(selector)).toBeVisible({ timeout });
  }

  /**
   * Click element with retry logic
   * @param {string} selector - Element selector
   * @param {number} retries - Number of retry attempts
   */
  async clickElement(selector, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        await this.page.click(selector);
        return true;
      } catch (e) {
        if (i === retries - 1) throw e;
        await this.page.waitForTimeout(500);
      }
    }
  }

  /**
   * Fill input field
   * @param {string} selector - Input selector
   * @param {string} value - Value to fill
   */
  async fillInput(selector, value) {
    await this.page.fill(selector, value);
  }

  /**
   * Get current URL
   */
  async getCurrentUrl() {
    return this.page.url();
  }

  /**
   * Check if element exists
   * @param {string} selector - Element selector
   */
  async elementExists(selector) {
    return await this.page.locator(selector).count() > 0;
  }

  /**
   * Take screenshot
   * @param {string} name - Screenshot name
   */
  async takeScreenshot(name) {
    await this.page.screenshot({ 
      path: `test-results/screenshots/${name}-${Date.now()}.png`,
      fullPage: true 
    });
  }

  /**
   * Get text content of element
   * @param {string} selector - Element selector
   */
  async getText(selector) {
    return await this.page.locator(selector).innerText();
  }

  /**
   * Wait for URL to contain specific path
   * @param {string} path - Path to wait for
   * @param {number} timeout - Timeout in milliseconds
   */
  async waitForUrl(path, timeout = 10000) {
    await expect(this.page).toHaveURL(new RegExp(path), { timeout });
  }

  /**
   * Scroll to element
   * @param {string} selector - Element selector
   */
  async scrollToElement(selector) {
    await this.page.locator(selector).scrollIntoViewIfNeeded();
  }

  /**
   * Select dropdown option
   * @param {string} selector - Select element selector
   * @param {string} value - Option value to select
   */
  async selectDropdown(selector, value) {
    await this.page.selectOption(selector, value);
  }

  /**
   * Upload file
   * @param {string} selector - File input selector
   * @param {string} filePath - Path to file
   */
  async uploadFile(selector, filePath) {
    await this.page.setInputFiles(selector, filePath);
  }

  /**
   * Handle dialog/alert
   * @param {Function} handler - Dialog handler function
   */
  async handleDialog(handler) {
    this.page.on('dialog', handler);
  }

  /**
   * Wait for API response
   * @param {string} urlPattern - URL pattern to match
   * @param {number} timeout - Timeout in milliseconds
   */
  async waitForApiResponse(urlPattern, timeout = 10000) {
    return await this.page.waitForResponse(
      response => response.url().includes(urlPattern) && response.status() === 200,
      { timeout }
    );
  }

  /**
   * Refresh page and wait for load
   */
  async refreshPage() {
    await this.page.reload();
    await this.waitForPageLoad();
  }

  /**
   * Clear browser storage
   */
  async clearStorage() {
    await this.page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  }
}

module.exports = { BasePage };
