import { BasePage } from './BasePage';

/**
 * Page Object for ParaBank User Registration (`register.htm`).
 */
export class RegisterPage extends BasePage {
  constructor(page) {
    super(page);
    this.firstName = page.locator('input[name="customer.firstName"]');
    this.lastName = page.locator('input[name="customer.lastName"]');
    this.address = page.locator('input[name="customer.address.street"]');
    this.city = page.locator('input[name="customer.address.city"]');
    this.state = page.locator('input[name="customer.address.state"]');
    this.zipcode = page.locator('input[name="customer.address.zipCode"]');
    this.phoneNumber = page.locator('input[name="customer.phoneNumber"]');
    this.ssn = page.locator('input[name="customer.ssn"]');
    this.username = page.locator('input[name="customer.username"]');
    this.password = page.locator('input[name="customer.password"]');
    this.repeatedpassword = page.locator('input[name="repeatedPassword"]');
    this.registerButton = page.getByRole('button', { name: 'Register' });

    this.validationErrors = page.locator('#customerForm span.error');
    this.usernameError = page.locator('[id="customer.username.errors"]');
    this.confirmPasswordError = page.locator('[id="repeatedPassword.errors"]');
    this.successMessage = page.locator('#rightPanel p').first();
  }

  async goto() {
    await this.navigate('register.htm');
  }

  async register(user) {
    await this.firstName.fill(user.firstName ?? '');
    await this.lastName.fill(user.lastName ?? '');
    await this.address.fill(user.address ?? '');
    await this.city.fill(user.city ?? '');
    await this.state.fill(user.state ?? '');
    await this.zipcode.fill(user.zipCode ?? '');
    if (user.phone !== undefined) {
      await this.phoneNumber.fill(user.phone);
    }
    await this.ssn.fill(user.ssn ?? '');
    await this.username.fill(user.username ?? '');
    await this.password.fill(user.password ?? '');
    await this.repeatedpassword.fill(user.repeatedpassword ?? user.password ?? '');

    await this.registerButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async submitEmpty() {
    await this.registerButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getAllValidationErrors() {
    return (await this.validationErrors.allTextContents()).map((t) => t.trim()).filter(Boolean);
  }
}
