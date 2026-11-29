import { BasePage } from './BasePage';

/**
 * Page Object for ParaBank Bill Pay (`billpay.htm`).
 */
export class BillPayPage extends BasePage {
  constructor(page) {
    super(page);
    this.billPayForm = page.locator('#billpayForm');
    this.payeeName = page.locator('input[name="payee.name"]');
    this.address = page.locator('input[name="payee.address.street"]');
    this.city = page.locator('input[name="payee.address.city"]');
    this.state = page.locator('input[name="payee.address.state"]');
    this.zipCode = page.locator('input[name="payee.address.zipCode"]');
    this.phoneNumber = page.locator('input[name="payee.phoneNumber"]');
    this.accountNumber = page.locator('input[name="payee.accountNumber"]');
    this.verifyAccount = page.locator('input[name="verifyAccount"]');
    this.amount = page.locator('input[name="amount"]');
    this.fromAccountSelect = page.locator('select[name="fromAccountId"]');
    this.sendPaymentButton = page.locator('input[value="Send Payment"]');

    this.resultContainer = page.locator('#billpayResult');
    this.resultHeading = page.locator('#billpayResult h1.title');
    this.payeeNameResult = page.locator('#payeeName');
    this.amountResult = page.locator('#amount');
    this.fromAccountResult = page.locator('#fromAccountId');
    this.errorContainer = page.locator('#billpayError');

    this.accountMismatchError = page.locator('#validationModel-verifyAccount-mismatch');
    this.accountInvalidError = page.locator('#validationModel-account-invalid');
    this.verifyAccountInvalidError = page.locator('#validationModel-verifyAccount-invalid');
    this.amountInvalidError = page.locator('#validationModel-amount-invalid');
  }

  async goto() {
    await this.navigate('billpay.htm');
    await this.waitForLoaded();
  }

  async waitForLoaded() {
    await this.billPayForm.waitFor({ state: 'visible', timeout: 15000 });
    await this.page.waitForFunction(
      () => document.querySelectorAll('select[name="fromAccountId"] option').length > 0,
      { timeout: 15000 }
    );
  }

  async fillPayeeDetails(payee) {
    await this.payeeName.fill(payee.name ?? '');
    await this.address.fill(payee.address ?? '');
    await this.city.fill(payee.city ?? '');
    await this.state.fill(payee.state ?? '');
    await this.zipCode.fill(payee.zipCode ?? '');
    await this.phoneNumber.fill(payee.phone ?? '');
    await this.accountNumber.fill(String(payee.accountNumber ?? ''));
    await this.verifyAccount.fill(String(payee.verifyAccount ?? ''));
    await this.amount.fill(String(payee.amount ?? ''));
    if (payee.fromAccountId) {
      await this.fromAccountSelect.selectOption(String(payee.fromAccountId));
    }
  }

  async sendPayment(payee) {
    await this.fillPayeeDetails(payee);
    await this.sendPaymentButton.click();
    // Wait for either client validation errors, confirmation result, or server error
    await this.page.waitForFunction(() => {
      const res = document.querySelector('#billpayResult');
      const err = document.querySelector('#billpayError');
      const valErrs = Array.from(document.querySelectorAll('#billpayForm span.error')).some(
        (el) => getComputedStyle(el).display !== 'none'
      );
      return (
        valErrs ||
        (res && getComputedStyle(res).display !== 'none') ||
        (err && getComputedStyle(err).display !== 'none')
      );
    }, { timeout: 15000 });
  }

  async submitEmpty() {
    await this.sendPaymentButton.click();
    await this.page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('#billpayForm span.error')).some(
          (el) => getComputedStyle(el).display !== 'none'
        ),
      { timeout: 15000 }
    );
  }

  async getVisibleValidationErrors() {
    return await this.page.evaluate(() =>
      Array.from(document.querySelectorAll('#billpayForm span.error'))
        .filter((el) => getComputedStyle(el).display !== 'none')
        .map((el) => ({ id: el.id, text: el.textContent.trim() }))
    );
  }
}
