/**
 * Base Page Object providing shared navigation and panel locators across ParaBank pages.
 */
export class BasePage {
  constructor(page) {
    this.page = page;
    this.leftWelcome = page.locator('#leftPanel p.smallText');
    this.openNewAccountLink = page.locator('#leftPanel a[href*="openaccount.htm"]');
    this.accountsOverviewLink = page.locator('#leftPanel a[href*="overview.htm"]');
    this.transferFundsLink = page.locator('#leftPanel a[href*="transfer.htm"]');
    this.billPayLink = page.locator('#leftPanel a[href*="billpay.htm"]');
    this.findTransactionsLink = page.locator('#leftPanel a[href*="findtrans.htm"]');
    this.logoutLink = page.locator('#leftPanel a[href*="logout.htm"]');

    this.rightPanel = page.locator('#rightPanel');
    this.rightPanelTitle = page.locator('#rightPanel h1.title').first();
    this.rightPanelError = page.locator('#rightPanel p.error').first();
  }

  async navigate(path) {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  async goToOpenNewAccount() {
    await this.openNewAccountLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async goToAccountsOverview() {
    await this.accountsOverviewLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async goToTransferFunds() {
    await this.transferFundsLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async goToBillPay() {
    await this.billPayLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async goToFindTransactions() {
    await this.findTransactionsLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async logout() {
    await this.logoutLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}
