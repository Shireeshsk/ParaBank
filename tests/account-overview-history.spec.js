import { test, expect } from '@playwright/test';
import { AccountsOverviewPage } from '../Pages/AccountsOverviewPage';
import { AccountActivityPage } from '../Pages/AccountActivityPage';
import { TransferFundsPage } from '../Pages/TransferFundsPage';
import { BillPayPage } from '../Pages/BillPayPage';
import { buildPayee, setupTwoAccounts } from '../utils/testData';

test.describe('Module 5: Account Overview and Transaction History', () => {
  test('OVR-01 [Positive]: Accounts Overview displays accurate balances and Total sum across accounts', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const overviewPage = new AccountsOverviewPage(page);

    await transferPage.goto();
    await transferPage.transfer('50', primaryAccount.accountId, secondAccount.accountId);

    await overviewPage.goto();
    const accounts = await overviewPage.getAccounts();
    expect(accounts).toHaveLength(2);

    const sum = accounts.reduce((acc, row) => acc + row.balance, 0);
    const total = await overviewPage.getTotalBalance();
    expect(total).toBeCloseTo(sum, 2);
    expect(total).toBeCloseTo(primaryAccount.balance + secondAccount.balance, 2);
  });

  test('ACT-01 [Positive]: Account Activity shows account metadata and Debit/Credit ledger entries', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const overviewPage = new AccountsOverviewPage(page);
    const activityPage = new AccountActivityPage(page);

    await transferPage.goto();
    await transferPage.transfer('75', primaryAccount.accountId, secondAccount.accountId);

    await overviewPage.goto();
    await overviewPage.openAccountActivity(primaryAccount.accountId);

    const srcDetails = await activityPage.getAccountDetails();
    expect(srcDetails.accountId).toBe(primaryAccount.accountId);
    expect(srcDetails.accountType).toBe('CHECKING');

    const srcTxs = await activityPage.getTransactions();
    expect(srcTxs.some((t) => t.description === 'Funds Transfer Sent' && t.debit === '$75.00')).toBe(true);

    await activityPage.gotoActivity(secondAccount.accountId);
    const destDetails = await activityPage.getAccountDetails();
    expect(destDetails.accountType).toBe('SAVINGS');
    const destTxs = await activityPage.getTransactions();
    expect(destTxs.some((t) => t.description === 'Funds Transfer Received' && t.credit === '$75.00')).toBe(true);
  });

  test('ACT-02 [Positive]: Filter Account Activity by Transaction Type (Credit, Debit, All)', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const activityPage = new AccountActivityPage(page);

    // Send $40 from primary -> second, and $15 back from second -> primary so primary has both Debit and Credit
    await transferPage.goto();
    await transferPage.transfer('40', primaryAccount.accountId, secondAccount.accountId);
    await transferPage.goto();
    await transferPage.transfer('15', secondAccount.accountId, primaryAccount.accountId);

    await activityPage.gotoActivity(primaryAccount.accountId);

    await activityPage.filterTransactions('All', 'Credit');
    const creditRows = await activityPage.getTransactions();
    expect(creditRows.length).toBeGreaterThanOrEqual(1);
    expect(creditRows.every((r) => r.credit.startsWith('$') && r.debit === '')).toBe(true);

    await activityPage.filterTransactions('All', 'Debit');
    const debitRows = await activityPage.getTransactions();
    expect(debitRows.length).toBeGreaterThanOrEqual(1);
    expect(debitRows.every((r) => r.debit.startsWith('$') && r.credit === '')).toBe(true);

    await activityPage.filterTransactions('All', 'All');
    const allRows = await activityPage.getTransactions();
    expect(allRows.length).toBe(creditRows.length + debitRows.length);
  });

  test('ACT-03 [Edge]: Filtering Account Activity by an inactive Month displays "No transactions found."', async ({ page }) => {
    const { primaryAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const activityPage = new AccountActivityPage(page);

    const inactiveMonth = new Date().getMonth() === 0 ? 'February' : 'January';

    await activityPage.gotoActivity(primaryAccount.accountId);
    await activityPage.filterTransactions(inactiveMonth, 'All');

    const rows = await activityPage.getTransactions();
    expect(rows).toHaveLength(0);
    await expect(activityPage.noTransactionsMessage).toBeVisible();
    await expect(activityPage.noTransactionsMessage).toHaveText('No transactions found.');
  });

  test('TXN-01 [Positive]: Transaction Detail page displays matching ID, Date, Description, Type, and Amount', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const activityPage = new AccountActivityPage(page);

    await transferPage.goto();
    await transferPage.transfer('33.50', primaryAccount.accountId, secondAccount.accountId);

    await activityPage.gotoActivity(primaryAccount.accountId);
    const txs = await activityPage.getTransactions();
    const targetIndex = txs.findIndex((t) => t.debit === '$33.50');
    expect(targetIndex).toBeGreaterThanOrEqual(0);
    const targetTx = txs[targetIndex];

    await activityPage.openTransactionDetail(targetIndex);
    const detail = await activityPage.getTransactionDetail();

    expect(detail['Transaction ID']).toBe(targetTx.id);
    expect(detail['Date']).toBe(targetTx.date);
    expect(detail['Description']).toBe('Funds Transfer Sent');
    expect(detail['Type']).toBe('Debit');
    expect(detail['Amount']).toBe('$33.50');
  });

  test('FND-01 [Positive]: Find Transactions locates transaction by Transaction ID and by Amount', async ({ page }) => {
    const { primaryAccount, secondAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const transferPage = new TransferFundsPage(page);
    const activityPage = new AccountActivityPage(page);

    await transferPage.goto();
    await transferPage.transfer('42.25', primaryAccount.accountId, secondAccount.accountId);

    await activityPage.gotoActivity(primaryAccount.accountId);
    const txs = await activityPage.getTransactions();
    const transferTx = txs.find((t) => t.debit === '$42.25');
    expect(transferTx).toBeDefined();

    // Find by ID
    await activityPage.gotoFindTransactions();
    await activityPage.findById(primaryAccount.accountId, transferTx.id);
    await expect(activityPage.findResultContainer).toBeVisible();
    const byIdRows = await activityPage.getTransactions();
    expect(byIdRows.some((r) => r.id === transferTx.id && r.debit === '$42.25')).toBe(true);

    // Find by Amount
    await activityPage.gotoFindTransactions();
    await activityPage.findByAmount(primaryAccount.accountId, '42.25');
    await expect(activityPage.findResultContainer).toBeVisible();
    const byAmtRows = await activityPage.getTransactions();
    expect(byAmtRows.some((r) => r.id === transferTx.id && r.debit === '$42.25')).toBe(true);
  });

  test('FND-02 [Edge / DEF-12]: Find Transactions by Amount after Bill Pay should not render malformed NaN-NaN-NaN rows', async ({ page }) => {
    const { primaryAccount } = await setupTwoAccounts(page, 'SAVINGS');
    const billPayPage = new BillPayPage(page);
    const activityPage = new AccountActivityPage(page);

    await billPayPage.goto();
    await billPayPage.sendPayment(buildPayee({ amount: '15.25', fromAccountId: primaryAccount.accountId }));
    await expect(billPayPage.resultContainer).toBeVisible();

    await activityPage.gotoFindTransactions();
    await activityPage.findByAmount(primaryAccount.accountId, '15.25');
    const rows = await activityPage.getTransactions();

    test.fail(true, 'DEF-12: Find Transactions renders malformed NaN-NaN-NaN / undefined row');
    expect(rows.some((r) => r.date.includes('NaN') || r.description === 'undefined')).toBe(false);
  });
});
