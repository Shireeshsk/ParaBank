import { BasePage } from './BasePage';

/**
 * Page Object for Account Activity (`activity.htm`), Transaction Details (`transaction.htm`),
 * and Find Transactions (`findtrans.htm`).
 */
export class AccountActivityPage extends BasePage {
  constructor(page) {
    super(page);
    // Activity (`activity.htm`)
    this.accountIdLabel = page.locator('#accountId');
    this.accountTypeLabel = page.locator('#accountType');
    this.balanceLabel = page.locator('#balance');
    this.availableBalanceLabel = page.locator('#availableBalance');
    this.monthSelect = page.locator('#month');
    this.transactionTypeSelect = page.locator('#transactionType');
    this.goButton = page.locator('input[value="Go"]');
    this.transactionTable = page.locator('#transactionTable');
    this.transactionRows = page.locator('#transactionTable tbody tr');
    this.noTransactionsMessage = page.locator('#noTransactions');

    // Find Transactions (`findtrans.htm`)
    this.findAccountSelect = page.locator('#accountId');
    this.transactionIdInput = page.locator('#transactionId');
    this.findByIdButton = page.locator('#findById');
    this.transactionDateInput = page.locator('#transactionDate');
    this.findByDateButton = page.locator('#findByDate');
    this.fromDateInput = page.locator('#fromDate');
    this.toDateInput = page.locator('#toDate');
    this.findByDateRangeButton = page.locator('#findByDateRange');
    this.findAmountInput = page.locator('#amount');
    this.findByAmountButton = page.locator('#findByAmount');
    this.findResultContainer = page.locator('#resultContainer');
    this.findErrorContainer = page.locator('#errorContainer');
  }

  async gotoActivity(accountId) {
    await this.navigate(`activity.htm?id=${accountId}`);
    await this.waitForActivityLoaded();
  }

  async waitForActivityLoaded() {
    await this.page.waitForFunction(
      () => {
        const idEl = document.querySelector('#accountId');
        return idEl && idEl.textContent.trim().length > 0;
      },
      { timeout: 15000 }
    );
    await this.page.waitForFunction(
      () => {
        const rows = document.querySelectorAll('#transactionTable tbody tr');
        const noTransactions = document.querySelector('#noTransactions');
        return rows.length > 0 || (noTransactions && getComputedStyle(noTransactions).display !== 'none');
      },
      { timeout: 15000 }
    );
  }

  async getAccountDetails() {
    await this.waitForActivityLoaded();
    return {
      accountId: (await this.accountIdLabel.textContent()).trim(),
      accountType: (await this.accountTypeLabel.textContent()).trim(),
      balance: (await this.balanceLabel.textContent()).trim(),
      availableBalance: (await this.availableBalanceLabel.textContent()).trim(),
    };
  }

  async filterTransactions(month, type) {
    await this.monthSelect.selectOption(month);
    await this.transactionTypeSelect.selectOption(type);
    const previousRows = await this.transactionRows.allTextContents();
    const previousEmptyState = await this.noTransactionsMessage.isVisible();
    await this.goButton.click();
    await this.page.waitForFunction(
      ({ previousRows, previousEmptyState }) => {
        const rows = Array.from(document.querySelectorAll('#transactionTable tbody tr')).map((row) =>
          row.textContent.trim()
        );
        const noTransactions = document.querySelector('#noTransactions');
        const emptyState = Boolean(noTransactions && getComputedStyle(noTransactions).display !== 'none');
        return JSON.stringify(rows) !== JSON.stringify(previousRows) || emptyState !== previousEmptyState;
      },
      { previousRows, previousEmptyState },
      { timeout: 15000 }
    );
  }

  async getTransactions() {
    return await this.page.evaluate(() =>
      Array.from(document.querySelectorAll('#transactionTable tbody tr')).map((tr) => {
        const cells = Array.from(tr.querySelectorAll('td')).map((td) => td.textContent.trim());
        const href = tr.querySelector('a')?.getAttribute('href') || '';
        const idMatch = href.match(/id=(\d+)/);
        return {
          id: idMatch ? idMatch[1] : null,
          date: cells[0] ?? '',
          description: cells[1] ?? '',
          debit: cells[2] ?? '',
          credit: cells[3] ?? '',
          href,
        };
      })
    );
  }

  async openTransactionDetail(index = 0) {
    await this.transactionRows.nth(index).locator('a').click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getTransactionDetail() {
    await this.page.locator('#rightPanel table').waitFor({ state: 'visible', timeout: 15000 });
    return await this.page.evaluate(() => {
      const details = {};
      document.querySelectorAll('#rightPanel table tr').forEach((tr) => {
        const cells = tr.querySelectorAll('td');
        if (cells.length >= 2) {
          const key = cells[0].textContent.replace(':', '').trim();
          const val = cells[1].textContent.trim();
          details[key] = val;
        }
      });
      return details;
    });
  }

  async gotoFindTransactions() {
    await this.navigate('findtrans.htm');
    await this.page.waitForFunction(
      () => document.querySelectorAll('#accountId option').length > 0,
      { timeout: 15000 }
    );
  }

  async findById(accountId, transactionId) {
    await this.findAccountSelect.selectOption(String(accountId));
    await this.transactionIdInput.fill(String(transactionId));
    await this.findByIdButton.click();
    await this.waitForFindResults();
  }

  async findByAmount(accountId, amount) {
    await this.findAccountSelect.selectOption(String(accountId));
    await this.findAmountInput.fill(String(amount));
    await this.findByAmountButton.click();
    await this.waitForFindResults();
  }

  async findByDate(accountId, dateStr) {
    await this.findAccountSelect.selectOption(String(accountId));
    await this.transactionDateInput.fill(dateStr);
    await this.findByDateButton.click();
    await this.waitForFindResults();
  }

  async waitForFindResults() {
    await this.page.waitForFunction(() => {
      const res = document.querySelector('#resultContainer');
      const err = document.querySelector('#errorContainer');
      return (
        (res && getComputedStyle(res).display !== 'none') ||
        (err && getComputedStyle(err).display !== 'none')
      );
    }, { timeout: 15000 });
  }
}
