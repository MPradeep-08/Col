// Login Page Object Model
const { BasePage } = require('./base-page');
const { expect } = require('@playwright/test');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    
    // Selectors
    this.emailInput = 'input[type="email"]';
    this.passwordInput = 'input[type="password"]';
    this.submitButton = 'button[type="submit"]';
    this.loginForm = 'form';
    this.errorMessage = '.error, .alert, [role="alert"], .text-red-500';
    this.rememberMeCheckbox = 'input[type="checkbox"][name*="remember"], #remember-me';
    this.forgotPasswordLink = 'a[href*="forgot-password"], a:has-text("Forgot")';
    this.registerLink = 'a[href*="register"], a:has-text("Sign up"), a:has-text("Register")';
  }

  /**
   * Navigate to login page
   */
  async goto() {
    await super.goto('/login');
  }

  /**
   * Login with credentials
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {boolean} rememberMe - Whether to check remember me
   */
  async login(email, password, rememberMe = false) {
    await this.goto();
    await this.fillInput(this.emailInput, email);
    await this.fillInput(this.passwordInput, password);
    
    if (rememberMe) {
      const rememberExists = await this.elementExists(this.rememberMeCheckbox);
      if (rememberExists) {
        await this.page.check(this.rememberMeCheckbox);
      }
    }
    
    // Wait for login API response before clicking
    const loginPromise = this.waitForApiResponse('/api/auth/login', 10000);
    await this.clickElement(this.submitButton);
    
    try {
      await loginPromise;
    } catch (e) {
      // API call may not be made if validation fails client-side
    }
    
    await this.page.waitForTimeout(2000);
  }

  /**
   * Assert successful login
   * @param {string} expectedPath - Expected redirect path
   */
  async assertLoginSuccess(expectedPath = '/dashboard') {
    const currentUrl = await this.getCurrentUrl();
    expect(currentUrl).not.toContain('/login');
    
    // Check for dashboard or role-specific page
    if (expectedPath) {
      expect(currentUrl).toContain(expectedPath);
    }
  }

  /**
   * Assert login failure
   */
  async assertLoginFailure() {
    // Should stay on login page
    const currentUrl = await this.getCurrentUrl();
    expect(currentUrl).toContain('/login');
    
    // Should show error message
    const errorVisible = await this.elementExists(this.errorMessage);
    expect(errorVisible).toBeTruthy();
  }

  /**
   * Login with invalid credentials
   * @param {string} email - Invalid email
   * @param {string} password - Invalid password
   */
  async loginWithInvalidCredentials(email, password) {
    await this.login(email, password);
    await this.assertLoginFailure();
  }

  /**
   * Click forgot password link
   */
  async clickForgotPassword() {
    await this.clickElement(this.forgotPasswordLink);
  }

  /**
   * Click register link
   */
  async clickRegister() {
    await this.clickElement(this.registerLink);
  }

  /**
   * Check if login form is visible
   */
  async isLoginFormVisible() {
    return await this.elementExists(this.loginForm);
  }

  /**
   * Get error message text
   */
  async getErrorMessage() {
    if (await this.elementExists(this.errorMessage)) {
      return await this.getText(this.errorMessage);
    }
    return null;
  }

  /**
   * Clear form fields
   */
  async clearForm() {
    await this.page.fill(this.emailInput, '');
    await this.page.fill(this.passwordInput, '');
  }

  /**
   * Test form validation - empty fields
   */
  async testEmptyFieldsValidation() {
    await this.goto();
    await this.clearForm();
    await this.clickElement(this.submitButton);
    
    // Should show validation error or stay on page
    const currentUrl = await this.getCurrentUrl();
    expect(currentUrl).toContain('/login');
  }
}

module.exports = { LoginPage };
