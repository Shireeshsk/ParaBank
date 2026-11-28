import { BasePage } from './BasePage';

/**
 * Page Object for ParaBank Login (`index.htm` / `login.htm`) and Customer Lookup (`lookup.htm`).
 */
export class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.usernameInput = page.locator('#loginPanel input[name="username"]');
    this.passwordInput = page.locator('#loginPanel input[name="password"]');
    this.loginButton = page.locator('#loginPanel input[value="Log In"]');
    this.forgotLoginLink = page.locator('#loginPanel a[href*="lookup.htm"]');
    this.registerLink = page.locator('#loginPanel a[href*="register.htm"]');
    this.loginPanelHeading = page.getByRole('heading', { name: 'Customer Login' });

    // Customer Lookup (`lookup.htm`)
    this.lookupFirstName = page.locator('#firstName');
    this.lookupLastName = page.locator('#lastName');
    this.lookupStreet = page.locator('[id="address.street"]');
    this.lookupCity = page.locator('[id="address.city"]');
    this.lookupState = page.locator('[id="address.state"]');
    this.lookupZipCode = page.locator('[id="address.zipCode"]');
    this.lookupSsn = page.locator('#ssn');
    this.findLoginButton = page.locator('input[value="Find My Login Info"]');
    this.lookupErrors = page.locator('#lookupForm span.error');
  }

  async goto() {
    await this.navigate('index.htm');
  }

  async gotoLookup() {
    await this.navigate('lookup.htm');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async submitEmptyLogin() {
    await this.loginButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async lookupCustomer(customer) {
    await this.lookupFirstName.fill(customer.firstName ?? '');
    await this.lookupLastName.fill(customer.lastName ?? '');
    await this.lookupStreet.fill(customer.address ?? '');
    await this.lookupCity.fill(customer.city ?? '');
    await this.lookupState.fill(customer.state ?? '');
    await this.lookupZipCode.fill(customer.zipCode ?? '');
    await this.lookupSsn.fill(customer.ssn ?? '');
    await this.findLoginButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getLookupErrors() {
    return (await this.lookupErrors.allTextContents()).map((t) => t.trim()).filter(Boolean);
  }
}
