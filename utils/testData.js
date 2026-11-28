import { RegisterPage } from '../Pages/RegisterPage';
import { AccountsOverviewPage } from '../Pages/AccountsOverviewPage';
import { OpenAccountPage } from '../Pages/OpenAccountPage';

/**
 * Generates a unique short username (<= 16 chars) to stay safely under ParaBank's
 * ~21-23 char DB column limit (see DEF-02).
 */
export function generateUniqueUsername(prefix = 'qa') {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const timeTail = String(Date.now()).slice(-5);
  return `${prefix}_${timeTail}${randomPart}`;
}

export function buildUser(overrides = {}) {
  const password = overrides.password ?? 'Test@12345';
  const ssn =
    overrides.ssn ??
    `${Math.floor(100 + Math.random() * 899)}-${Math.floor(10 + Math.random() * 89)}-${Math.floor(1000 + Math.random() * 8999)}`;

  return {
    firstName: 'Test',
    lastName: 'User',
    address: '123 Test Street',
    city: 'Hyderabad',
    state: 'Telangana',
    zipCode: '500001',
    phone: '9999999999',
    ssn,
    username: generateUniqueUsername(),
    password,
    repeatedpassword: password,
    ...overrides,
  };
}

export function buildPayee(overrides = {}) {
  return {
    name: 'Acme Electric',
    address: '456 Power Ave',
    city: 'Austin',
    state: 'TX',
    zipCode: '78701',
    phone: '5551234567',
    accountNumber: '12345',
    verifyAccount: '12345',
    amount: '25.50',
    ...overrides,
  };
}

export function parseCurrency(value) {
  return Number(String(value).replace(/[^0-9.-]/g, ''));
}

/**
 * Registers a fresh user (leaving them logged in) and returns the user + initial account ID.
 */
export async function registerUserWithPrimaryAccount(page, overrides = {}) {
  const registerPage = new RegisterPage(page);
  const overviewPage = new AccountsOverviewPage(page);
  const user = buildUser(overrides);

  await registerPage.goto();
  await registerPage.register(user);

  await overviewPage.goto();
  const accounts = await overviewPage.getAccounts();

  return {
    user,
    primaryAccount: accounts[0],
  };
}

/**
 * Registers a fresh user and opens a second account (SAVINGS by default).
 */
export async function setupTwoAccounts(page, secondAccountType = 'SAVINGS') {
  const { user, primaryAccount } = await registerUserWithPrimaryAccount(page);
  const openAccountPage = new OpenAccountPage(page);
  const overviewPage = new AccountsOverviewPage(page);

  await openAccountPage.goto();
  await openAccountPage.openAccount(secondAccountType, primaryAccount.accountId);
  const secondAccountId = await openAccountPage.getNewAccountId();

  await overviewPage.goto();
  const accounts = await overviewPage.getAccounts();
  const updatedPrimary = accounts.find((a) => a.accountId === primaryAccount.accountId);
  const secondAccount = accounts.find((a) => a.accountId === secondAccountId);

  return {
    user,
    primaryAccount: updatedPrimary,
    secondAccount,
  };
}
