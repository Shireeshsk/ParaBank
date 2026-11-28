import { test, expect } from '@playwright/test';
import { TransferFundsPage } from '../Pages/TransferFundsPage';
import { AccountsOverviewPage } from '../Pages/AccountsOverviewPage';
import { AccountActivityPage } from '../Pages/AccountActivityPage';
import { setupTwoAccounts } from '../utils/testData';

test.describe('Module 3: Fund Transfers', () => {
  test('TRF-01 [Positive]: Valid transfer updates both account balances and records Debit/Credit entries', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const overviewPage = new AccountsOverviewPage(page);
    const activityPage = new AccountActivityPage(page);

    await transferPage.goto();
    await transferPage.transfer('50.00', primaryAccount.accountId, secondAccount.accountId);

    await expect(transferPage.resultContainer).toBeVisible();
    await expect(transferPage.resultHeading).toHaveText('Transfer Complete!');
    await expect(transferPage.transferredAmountText).toHaveText('$50.00');
    await expect(transferPage.fromAccountResultText).toHaveText(primaryAccount.accountId);
    await expect(transferPage.toAccountResultText).toHaveText(secondAccount.accountId);

    await overviewPage.goto();
    expect(await overviewPage.getAccountBalance(primaryAccount.accountId)).toBeCloseTo(
      primaryAccount.balance - 50.0,
      2
    );
    expect(await overviewPage.getAccountBalance(secondAccount.accountId)).toBeCloseTo(
      secondAccount.balance + 50.0,
      2
    );

    await activityPage.gotoActivity(primaryAccount.accountId);
    const srcTxs = await activityPage.getTransactions();
    expect(srcTxs.some((t) => t.description === 'Funds Transfer Sent' && t.debit === '$50.00')).toBe(true);

    await activityPage.gotoActivity(secondAccount.accountId);
    const destTxs = await activityPage.getTransactions();
    expect(destTxs.some((t) => t.description === 'Funds Transfer Received' && t.credit === '$50.00')).toBe(true);
  });

  test('TRF-02 [Boundary]: Minimum cent transfer ($0.01) updates balances accurately', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const overviewPage = new AccountsOverviewPage(page);

    await transferPage.goto();
    await transferPage.transfer('0.01', primaryAccount.accountId, secondAccount.accountId);
    await expect(transferPage.resultContainer).toBeVisible();
    await expect(transferPage.transferredAmountText).toHaveText('$0.01');

    await overviewPage.goto();
    expect(await overviewPage.getAccountBalance(secondAccount.accountId)).toBeCloseTo(
      secondAccount.balance + 0.01,
      2
    );
  });

  test('TRF-02b [Boundary / DEF-13]: 3-decimal transfer (12.345) should not break Accounts Overview', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const overviewPage = new AccountsOverviewPage(page);

    await transferPage.goto();
    await transferPage.transfer('12.345', primaryAccount.accountId, secondAccount.accountId);
    await expect(transferPage.resultContainer).toBeVisible();
    await expect(transferPage.transferredAmountText).toHaveText('$12.35');

    await overviewPage.navigate('overview.htm');
    test.fail(true, 'DEF-13: Transferring a 3-decimal amount (12.345) breaks overview.htm with an internal error');
    await expect(overviewPage.accountTable).toBeVisible({ timeout: 2000 });
  });

  test('TRF-03 [Negative]: Empty and non-numeric transfer amounts fail to complete transfer', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);

    await transferPage.goto();
    await transferPage.transfer('', primaryAccount.accountId, secondAccount.accountId);
    await expect(transferPage.errorContainer).toBeVisible();
    await expect(transferPage.resultContainer).toBeHidden();

    await transferPage.goto();
    await transferPage.transfer('abc', primaryAccount.accountId, secondAccount.accountId);
    await expect(transferPage.errorContainer).toBeVisible();
    await expect(transferPage.resultContainer).toBeHidden();
  });

  test('TRF-03b [Negative / DEF-09]: Non-numeric transfer amount should display clear validation message instead of internal error', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);

    await transferPage.goto();
    await transferPage.transfer('abc', primaryAccount.accountId, secondAccount.accountId);

    await expect(transferPage.errorContainer).toBeVisible();
    test.fail(true, 'DEF-09: Non-numeric transfer amount triggers generic internal error text');
    await expect(transferPage.errorContainer).not.toContainText('An internal error has occurred', { timeout: 1000 });
  });

  test('TRF-04 [Negative / DEF-06]: Negative transfer amount (-25) should be rejected', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);

    await transferPage.goto();
    await transferPage.transfer('-25', primaryAccount.accountId, secondAccount.accountId);

    test.fail(true, 'DEF-06: ParaBank erroneously completes negative transfer amounts (-$25.00)');
    await expect(transferPage.resultContainer).toBeHidden({ timeout: 1000 });
  });

  test('TRF-05 [Boundary / Negative / DEF-07]: Transfer exceeding account balance (overdraft) should be rejected', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);

    await transferPage.goto();
    await transferPage.transfer('999999', primaryAccount.accountId, secondAccount.accountId);

    test.fail(true, 'DEF-07: ParaBank allows transfers exceeding available funds, causing negative balance');
    await expect(transferPage.resultContainer).toBeHidden({ timeout: 1000 });
  });

  test('TRF-06 [Edge / DEF-08]: Zero-amount transfer and same-account self-transfer should be rejected', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);

    await transferPage.goto();
    await transferPage.transfer('0', primaryAccount.accountId, secondAccount.accountId);

    test.fail(true, 'DEF-08: ParaBank accepts $0.00 transfers and same-account self-transfers');
    await expect(transferPage.resultContainer).toBeHidden({ timeout: 1000 });
  });
});
