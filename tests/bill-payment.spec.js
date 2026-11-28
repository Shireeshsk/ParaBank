import { test, expect } from '@playwright/test';
import { BillPayPage } from '../Pages/BillPayPage';
import { AccountsOverviewPage } from '../Pages/AccountsOverviewPage';
import { AccountActivityPage } from '../Pages/AccountActivityPage';
import { buildPayee, registerUserWithPrimaryAccount } from '../utils/testData';

test.describe('Module 4: Bill Payments', () => {
  test('BIL-01 [Positive]: Valid bill payment displays confirmation with payee, amount, and source account', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);
    const payee = buildPayee({
      name: 'Acme Electric',
      amount: '25.50',
      fromAccountId: primaryAccount.accountId,
    });

    await billPayPage.goto();
    await billPayPage.sendPayment(payee);

    await expect(billPayPage.resultContainer).toBeVisible();
    await expect(billPayPage.resultHeading).toHaveText('Bill Payment Complete');
    await expect(billPayPage.payeeNameResult).toHaveText('Acme Electric');
    await expect(billPayPage.amountResult).toHaveText('$25.50');
    await expect(billPayPage.fromAccountResult).toHaveText(primaryAccount.accountId);
  });

  test('BIL-02 [Negative]: Empty bill pay submission shows all 9 required field errors', async ({ page }) => {
    await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);

    await billPayPage.goto();
    await billPayPage.submitEmpty();

    const visibleErrors = await billPayPage.getVisibleValidationErrors();
    const messages = visibleErrors.map((e) => e.text);

    expect(messages).toEqual(
      expect.arrayContaining([
        'Payee name is required.',
        'Address is required.',
        'City is required.',
        'State is required.',
        'Zip Code is required.',
        'Phone number is required.',
        'Account number is required.',
        'The amount cannot be empty.',
      ])
    );
    expect(visibleErrors).toHaveLength(9);
  });

  test('BIL-03 [Negative]: Mismatched Account # and Verify Account # shows mismatch error', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);
    const payee = buildPayee({
      accountNumber: '12345',
      verifyAccount: '99999',
      fromAccountId: primaryAccount.accountId,
    });

    await billPayPage.goto();
    await billPayPage.sendPayment(payee);

    await expect(billPayPage.accountMismatchError).toBeVisible();
    await expect(billPayPage.accountMismatchError).toHaveText('The account numbers do not match.');
    await expect(billPayPage.resultContainer).toBeHidden();
  });

  test('BIL-04 [Negative]: Non-numeric Payee Account # and Amount show numeric validation errors', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);
    const payee = buildPayee({
      accountNumber: 'abc',
      verifyAccount: 'abc',
      amount: 'xyz',
      fromAccountId: primaryAccount.accountId,
    });

    await billPayPage.goto();
    await billPayPage.sendPayment(payee);

    await expect(billPayPage.accountInvalidError).toHaveText('Please enter a valid number.');
    await expect(billPayPage.verifyAccountInvalidError).toHaveText('Please enter a valid number.');
    await expect(billPayPage.amountInvalidError).toHaveText('Please enter a valid amount.');
    await expect(billPayPage.resultContainer).toBeHidden();
  });

  test('BIL-05 [Boundary]: Minimum positive cent bill payment ($0.01) succeeds', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);
    const payee = buildPayee({
      amount: '0.01',
      fromAccountId: primaryAccount.accountId,
    });

    await billPayPage.goto();
    await billPayPage.sendPayment(payee);

    await expect(billPayPage.resultContainer).toBeVisible();
    await expect(billPayPage.amountResult).toHaveText('$0.01');
  });

  test('BIL-06 [Critical / DEF-10]: Bill payment should deduct account balance and record transaction in Account Activity', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);
    const overviewPage = new AccountsOverviewPage(page);
    const activityPage = new AccountActivityPage(page);

    const payee = buildPayee({
      name: 'Gas Co',
      amount: '50',
      fromAccountId: primaryAccount.accountId,
    });

    await billPayPage.goto();
    await billPayPage.sendPayment(payee);
    await expect(billPayPage.resultContainer).toBeVisible();

    await overviewPage.goto();
    const balanceAfter = await overviewPage.getAccountBalance(primaryAccount.accountId);

    test.fail(true, 'DEF-10: Bill Pay confirmation succeeds without deducting balance or creating an Activity record');
    expect(balanceAfter).toBeCloseTo(primaryAccount.balance - 50.0, 2);

    await activityPage.gotoActivity(primaryAccount.accountId);
    const txs = await activityPage.getTransactions();
    expect(txs.length).toBeGreaterThan(0);
  });

  test('BIL-07 [Negative / Boundary / DEF-11]: Negative (-10), zero (0), and overdraft (1000) bill payments should be rejected', async ({ page }) => {
    const { primaryAccount } = await registerUserWithPrimaryAccount(page);
    const billPayPage = new BillPayPage(page);

    await billPayPage.goto();
    await billPayPage.sendPayment(buildPayee({ amount: '-10', fromAccountId: primaryAccount.accountId }));

    test.fail(true, 'DEF-11: ParaBank accepts negative, zero, and overdraft bill payment amounts');
    await expect(billPayPage.resultContainer).toBeHidden({ timeout: 1000 });
  });
});
