import { BasePage } from './BasePage';
import { parseCurrency } from '../utils/testData';

/**
 * Page Object for ParaBank Accounts Overview (`overview.htm`).
 */
export class AccountsOverviewPage extends BasePage {
  constructor(page) {
    super(page);
    this.accountTable = page.locator('#accountTable');
    this.tableRows = page.locator('#accountTable tbody tr');
  }

  async goto() {
    await this.navigate('overview.htm');
    await this.waitForLoaded();
  }

  async waitForLoaded() {
    await this.accountTable.waitFor({ state: 'visible', timeout: 15000 });
    await this.page.waitForFunction(
      () => {
        const rows = document.querySelectorAll('#accountTable tbody tr');
        return rows.length >= 2 && Array.from(rows).some((r) => r.textContent.includes('Total'));
      },
      { timeout: 15000 }
    );
  }

  /**
   * Returns all individual account rows (excluding the Total summary row).
   */
  async getAccounts() {
    await this.waitForLoaded();
    const rawRows = await this.page.evaluate(() =>
      Array.from(document.querySelectorAll('#accountTable tbody tr')).map((tr) =>
        Array.from(tr.querySelectorAll('td')).map((td) => td.textContent.trim())
      )
    );

    return rawRows
      .filter((cells) => cells.length >= 3 && cells[0] !== 'Total')
      .map((cells) => ({
        accountId: cells[0],
        balanceText: cells[1],
        balance: parseCurrency(cells[1]),
        availableText: cells[2],
        available: parseCurrency(cells[2]),
      }));
  }

  async getAccountBalance(accountId) {
    const accounts = await this.getAccounts();
    const match = accounts.find((a) => a.accountId === String(accountId));
    return match ? match.balance : null;
  }

  async getTotalBalance() {
    await this.waitForLoaded();
    const totalText = await this.page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('#accountTable tbody tr'));
      const totalRow = rows.find((r) => r.textContent.includes('Total'));
      return totalRow ? totalRow.querySelectorAll('td')[1]?.textContent?.trim() : null;
    });
    return totalText ? parseCurrency(totalText) : null;
  }

  async openAccountActivity(accountId) {
    await this.page.locator(`#accountTable a[href*="id=${accountId}"]`).click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}
