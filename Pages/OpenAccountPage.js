import { BasePage } from './BasePage';

/**
 * Page Object for ParaBank Open New Account (`openaccount.htm`).
 */
export class OpenAccountPage extends BasePage {
  constructor(page) {
    super(page);
    this.accountTypeSelect = page.locator('#type');
    this.fromAccountSelect = page.locator('#fromAccountId');
    this.openAccountButton = page.locator('input[value="Open New Account"]');

    this.resultContainer = page.locator('#openAccountResult');
    this.resultHeading = page.locator('#openAccountResult h1.title');
    this.newAccountIdLink = page.locator('#newAccountId');
    this.errorContainer = page.locator('#openAccountError');
    this.errorHeading = page.locator('#openAccountError h1.title');
  }

  async goto() {
    await this.navigate('openaccount.htm');
    await this.waitForLoaded();
  }

  async waitForLoaded() {
    await this.accountTypeSelect.waitFor({ state: 'visible' });
    await this.page.waitForFunction(
      () => document.querySelectorAll('#fromAccountId option').length > 0,
      { timeout: 15000 }
    );
  }

  /**
   * Opens a new bank account.
   * @param {'CHECKING'|'SAVINGS'|'0'|'1'} accountType
   * @param {string} [fromAccountId]
   */
  async openAccount(accountType, fromAccountId) {
    const typeValue =
      accountType === 'CHECKING' ? '0' : accountType === 'SAVINGS' ? '1' : accountType;
    await this.accountTypeSelect.selectOption(typeValue);
    if (fromAccountId) {
      await this.fromAccountSelect.selectOption(fromAccountId);
    }
    await this.openAccountButton.click();
    await this.page.waitForFunction(() => {
      const res = document.querySelector('#openAccountResult');
      const err = document.querySelector('#openAccountError');
      return (
        (res && getComputedStyle(res).display !== 'none') ||
        (err && getComputedStyle(err).display !== 'none')
      );
    }, { timeout: 15000 });
  }

  async getNewAccountId() {
    return (await this.newAccountIdLink.textContent()).trim();
  }
}
