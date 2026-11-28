import { test, expect } from '@playwright/test';
import { RegisterPage } from '../Pages/RegisterPage';
import { LoginPage } from '../Pages/LoginPage';
import { AccountsOverviewPage } from '../Pages/AccountsOverviewPage';
import { buildUser, generateUniqueUsername } from '../utils/testData';

test.describe('Module 1: User Registration and Login', () => {
  test('REG-01 [Positive]: Register new user with all valid fields', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const user = buildUser({ firstName: 'Alice', lastName: 'Tester' });

    await registerPage.goto();
    await registerPage.register(user);

    await expect(registerPage.rightPanelTitle).toHaveText(`Welcome ${user.username}`);
    await expect(registerPage.successMessage).toContainText(
      'Your account was created successfully. You are now logged in.'
    );
    await expect(registerPage.leftWelcome).toHaveText(`Welcome ${user.firstName} ${user.lastName}`);
    await expect(registerPage.logoutLink).toBeVisible();
  });

  test('REG-02 [Positive]: Register new user omitting optional Phone # field', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const user = buildUser({ phone: '' });

    await registerPage.goto();
    await registerPage.register(user);

    await expect(registerPage.rightPanelTitle).toHaveText(`Welcome ${user.username}`);
    await expect(registerPage.successMessage).toContainText('Your account was created successfully');
  });

  test('REG-03 [Boundary]: Username of 20 characters succeeds', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const uname20 = (generateUniqueUsername('u20') + 'xxxxxxxxxx').slice(0, 20);
    const user = buildUser({ username: uname20 });

    await registerPage.goto();
    await registerPage.register(user);

    await expect(registerPage.rightPanelTitle).toHaveText(`Welcome ${uname20}`);
  });

  test('REG-03b [Boundary / DEF-02]: Unique username of 25 characters should not be misreported as duplicate', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const uname25 = (generateUniqueUsername('u25') + 'xxxxxxxxxxxxxxxx').slice(0, 25);
    const user = buildUser({ username: uname25 });

    await registerPage.goto();
    await registerPage.register(user);

    test.fail(true, 'DEF-02: ParaBank rejects 24+ char unique usernames with "This username already exists."');
    await expect(registerPage.usernameError).not.toHaveText('This username already exists.', { timeout: 1000 });
  });

  test('REG-04 [Negative]: Empty registration form displays all 10 required field errors', async ({ page }) => {
    const registerPage = new RegisterPage(page);

    await registerPage.goto();
    await registerPage.submitEmpty();

    const errors = await registerPage.getAllValidationErrors();
    expect(errors).toEqual(
      expect.arrayContaining([
        'First name is required.',
        'Last name is required.',
        'Address is required.',
        'City is required.',
        'State is required.',
        'Zip Code is required.',
        'Social Security Number is required.',
        'Username is required.',
        'Password is required.',
        'Password confirmation is required.',
      ])
    );
    expect(errors).toHaveLength(10);
  });

  test('REG-05 [Negative]: Registration fails when password and confirmation do not match', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const user = buildUser({ repeatedpassword: 'DifferentPassword@999' });

    await registerPage.goto();
    await registerPage.register(user);

    await expect(registerPage.confirmPasswordError).toHaveText('Passwords did not match.');
    await expect(registerPage.logoutLink).toBeHidden();
  });

  test('REG-06 [Negative]: Registration rejects duplicate username', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const user = buildUser();

    await registerPage.goto();
    await registerPage.register(user);
    await expect(registerPage.logoutLink).toBeVisible();
    await registerPage.logout();

    await registerPage.goto();
    await registerPage.register(user);

    await expect(registerPage.usernameError).toHaveText('This username already exists.');
  });

  test('LOG-01 [Positive]: Valid login navigates to Accounts Overview and logout ends session', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const loginPage = new LoginPage(page);
    const overviewPage = new AccountsOverviewPage(page);
    const user = buildUser({ firstName: 'Jane', lastName: 'Doe' });

    await registerPage.goto();
    await registerPage.register(user);
    await registerPage.logout();

    await expect(loginPage.loginPanelHeading).toHaveText('Customer Login');
    await loginPage.login(user.username, user.password);

    await expect(page).toHaveURL(/overview\.htm/);
    await overviewPage.waitForLoaded();
    await expect(overviewPage.leftWelcome).toHaveText(`Welcome ${user.firstName} ${user.lastName}`);

    await overviewPage.logout();
    await expect(loginPage.usernameInput).toBeVisible();
  });

  test('LOG-02 [Negative]: Empty login submission displays validation error', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.submitEmptyLogin();

    await expect(loginPage.rightPanelTitle).toHaveText('Error!');
    await expect(loginPage.rightPanelError).toHaveText('Please enter a username and password.');
  });

  test('LOG-03 [Negative / DEF-01]: Invalid credentials should return auth error instead of internal server error', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(`no_user_${Date.now()}`, 'InvalidPass@1');

    test.fail(true, 'DEF-01: ParaBank navigates to overview.htm and displays an internal error on invalid login');
    await expect(loginPage.rightPanelError).toContainText(/could not be verified/i, { timeout: 1000 });
  });

  test('LKP-01 [Security / DEF-03]: Customer lookup should not expose plaintext password or auto-authenticate', async ({ page }) => {
    const registerPage = new RegisterPage(page);
    const loginPage = new LoginPage(page);
    const user = buildUser();

    await registerPage.goto();
    await registerPage.register(user);
    await registerPage.logout();

    await loginPage.gotoLookup();
    await loginPage.lookupCustomer(user);

    // Verify lookup finds the user, then assert expected secure recovery behavior
    await expect(loginPage.rightPanel).toContainText(user.username);
    test.fail(true, 'DEF-03: Forgot Login Info displays plaintext password and auto-logs in user');
    await expect(loginPage.rightPanel).not.toContainText(user.password, { timeout: 1000 });
  });

  test('LKP-02 [Negative]: Customer lookup validates empty fields and handles unknown customer', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.gotoLookup();
    await loginPage.findLoginButton.click();
    await page.waitForLoadState('domcontentloaded');

    const errors = await loginPage.getLookupErrors();
    expect(errors).toHaveLength(7);

    await loginPage.lookupCustomer({
      firstName: 'Unknown',
      lastName: 'Person',
      address: '0 Nowhere Rd',
      city: 'Void',
      state: 'XX',
      zipCode: '00000',
      ssn: '000-00-0000',
    });

    await expect(loginPage.rightPanelTitle).toHaveText('Error!');
    await expect(loginPage.rightPanelError).toHaveText(
      'The customer information provided could not be found.'
    );
  });

  test('SEC-01 [Edge / DEF-04]: Direct navigation to protected page when logged out should redirect to login', async ({ page }) => {
    await page.goto('transfer.htm', { waitUntil: 'domcontentloaded' });

    test.fail(true, 'DEF-04: Unauthenticated direct access displays internal error instead of login redirect');
    await expect(page).toHaveURL(/index\.htm|login\.htm/, { timeout: 1000 });
  });
});
