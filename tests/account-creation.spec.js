import { test, expect } from '@playwright/test';
import { OpenAccountPage } from '../Pages/OpenAccountPage';
import { AccountsOverviewPage } from '../Pages/AccountsOverviewPage';
import { AccountActivityPage } from '../Pages/AccountActivityPage';
import { TransferFundsPage } from '../Pages/TransferFundsPage';
import { registerUserWithPrimaryAccount } from '../utils/testData';

test.describe('Module 2: Bank Account Creation', () => {
  test('ACC-01 [Positive]: Open a new CHECKING account and verify $100 minimum deposit transfer', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const openAccountPage = new OpenAccountPage(page);
    const overviewPage = new AccountsOverviewPage(page);

    await openAccountPage.goto();
    await openAccountPage.openAccount('CHECKING', primaryAccount.accountId);

    await expect(openAccountPage.resultContainer).toBeVisible();
    await expect(openAccountPage.resultHeading).toHaveText('Account Opened!');
    const newAccountId = await openAccountPage.getNewAccountId();
    expect(newAccountId).toMatch(/^\d+$/);

    await overviewPage.goto();
    const accounts = await overviewPage.getAccounts();
    const sourceAfter = accounts.find((a) => a.accountId === primaryAccount.accountId);
    const newAcc = accounts.find((a) => a.accountId === newAccountId);

    expect(newAcc).toBeDefined();
    expect(newAcc.balance).toBeCloseTo(100.0, 2);
    expect(sourceAfter.balance).toBeCloseTo(primaryAccount.balance - 100.0, 2);

    const total = await overviewPage.getTotalBalance();
    expect(total).toBeCloseTo(primaryAccount.balance, 2);
  });

  test('ACC-02 [Positive]: Open a new SAVINGS account and verify account type on Activity page', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const openAccountPage = new OpenAccountPage(page);
    const activityPage = new AccountActivityPage(page);

    await openAccountPage.goto();
    await openAccountPage.openAccount('SAVINGS', primaryAccount.accountId);

    await expect(openAccountPage.resultHeading).toHaveText('Account Opened!');
    const newAccountId = await openAccountPage.getNewAccountId();

    await openAccountPage.newAccountIdLink.click();
    await expect(page).toHaveURL(new RegExp(`activity\\.htm\\?id=${newAccountId}`));

    const details = await activityPage.getAccountDetails();
    expect(details.accountId).toBe(newAccountId);
    expect(details.accountType).toBe('SAVINGS');
    expect(details.balance).toBe('$100.00');
  });

  test('ACC-03 [Edge]: Open multiple accounts sequentially and verify Total balance invariant', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const openAccountPage = new OpenAccountPage(page);
    const overviewPage = new AccountsOverviewPage(page);

    await openAccountPage.goto();
    await openAccountPage.openAccount('CHECKING', primaryAccount.accountId);
    const checkingId = await openAccountPage.getNewAccountId();

    await openAccountPage.goto();
    await openAccountPage.openAccount('SAVINGS', primaryAccount.accountId);
    const savingsId = await openAccountPage.getNewAccountId();

    expect(checkingId).not.toBe(savingsId);

    await overviewPage.goto();
    const accounts = await overviewPage.getAccounts();
    expect(accounts).toHaveLength(3);

    const sumOfBalances = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    const total = await overviewPage.getTotalBalance();
    expect(total).toBeCloseTo(sumOfBalances, 2);
    expect(total).toBeCloseTo(primaryAccount.balance, 2);
  });

  test('ACC-04 [Negative / Boundary / DEF-05]: Opening new account when source balance is below $100 should be blocked', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const openAccountPage = new OpenAccountPage(page);
    const transferPage = new TransferFundsPage(page);

    // Create a second account, then drain primaryAccount below $100
    await openAccountPage.goto();
    await openAccountPage.openAccount('SAVINGS', primaryAccount.accountId);
    const secondId = await openAccountPage.getNewAccountId();

    await transferPage.goto();
    await transferPage.transfer('400', primaryAccount.accountId, secondId);
    await expect(transferPage.resultContainer).toBeVisible();

    // Primary account now has ~$15.50 (< $100 minimum opening deposit)
    await openAccountPage.goto();
    await openAccountPage.openAccount('SAVINGS', primaryAccount.accountId);

    test.fail(true, 'DEF-05: ParaBank allows opening new accounts even when source balance is below $100.00');
    await expect(openAccountPage.errorContainer).toBeVisible({ timeout: 1000 });
  });
});
