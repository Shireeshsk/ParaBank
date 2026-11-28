import { BasePage } from './BasePage';

/**
 * Page Object for ParaBank Transfer Funds (`transfer.htm`).
 */
export class TransferFundsPage extends BasePage {
  constructor(page) {
    super(page);
    this.transferForm = page.locator('#transferForm');
    this.amountInput = page.locator('#amount');
    this.fromAccountSelect = page.locator('#fromAccountId');
    this.toAccountSelect = page.locator('#toAccountId');
    this.transferButton = page.locator('input[value="Transfer"]');

    this.resultContainer = page.locator('#showResult');
    this.resultHeading = page.locator('#showResult h1.title');
    this.transferredAmountText = page.locator('#amountResult');
    this.fromAccountResultText = page.locator('#fromAccountIdResult');
    this.toAccountResultText = page.locator('#toAccountIdResult');

    this.errorContainer = page.locator('#showError');
    this.errorHeading = page.locator('#showError h1.title');
  }

  async goto() {
    await this.navigate('transfer.htm');
    await this.waitForLoaded();
  }

  async waitForLoaded() {
    await this.transferForm.waitFor({ state: 'visible', timeout: 15000 });
    await this.page.waitForFunction(
      () =>
        document.querySelectorAll('#fromAccountId option').length > 0 &&
        document.querySelectorAll('#toAccountId option').length > 0,
      { timeout: 15000 }
    );
  }

  async transfer(amount, fromAccountId, toAccountId) {
    await this.amountInput.fill(String(amount));
    if (fromAccountId) {
      await this.fromAccountSelect.selectOption(String(fromAccountId));
    }
    if (toAccountId) {
      await this.toAccountSelect.selectOption(String(toAccountId));
    }
    await this.transferButton.click();
    await this.page.waitForFunction(() => {
      const res = document.querySelector('#showResult');
      const err = document.querySelector('#showError');
      return (
        (res && getComputedStyle(res).display !== 'none') ||
        (err && getComputedStyle(err).display !== 'none')
      );
    }, { timeout: 15000 });
  }
}
