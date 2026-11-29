# ParaBank QA Automation Suite

Playwright end-to-end tests for the public [ParaBank demo application](https://parabank.parasoft.com/parabank/index.htm). The suite uses JavaScript and the Page Object Model to cover registration, accounts, transfers, bill payments, and transaction history.

## Project overview

| Area | Details |
| --- | --- |
| Framework | Playwright Test |
| Language | JavaScript |
| Browser project | Chromium (`Desktop Chrome`) |
| Test execution | One worker, no retries |
| Test coverage | 39 cases across five workflows |
| Defect tracking | 13 documented findings; DEF-10 was not reproduced in the 2026-11-29 bill-payment verification |

The public demo can change over time. Defect reports and execution results are therefore dated observations, not guarantees about current application behavior. See [Defect Report](docs/DEFECT_REPORT.md), [Test Cases](docs/TEST_CASES.md), and [Execution Report](docs/EXECUTION_REPORT.md).

## Test modules

1. Registration and login — `tests/registration-login.spec.js`
2. Account creation — `tests/account-creation.spec.js`
3. Fund transfers — `tests/fund-transfers.spec.js`
4. Bill payments — `tests/bill-payment.spec.js`
5. Account overview and transaction history — `tests/account-overview-history.spec.js`

Positive, negative, boundary, security, balance, and ledger scenarios are listed in the [test case matrix](docs/TEST_CASES.md).

## Repository layout

```text
Pages/                  Page objects and UI interactions
tests/                  Playwright specs
utils/testData.js        User, payee, and account setup helpers
docs/TEST_CASES.md       Scenario matrix
docs/DEFECT_REPORT.md    Reported ParaBank behaviors and current status
docs/EXECUTION_REPORT.md Dated execution records
playwright.config.js     Browser, timeout, worker, and reporter settings
```

## Requirements

- Node.js 20 or later (required by the locked Playwright version)
- npm
- Network access to the ParaBank demo

## Install

```bash
npm install
npx playwright install chromium
```

## Run tests

```bash
npm test
npm run test:headed
npm run test:ui

# Run an individual module
npm run test:registration
npm run test:accounts
npm run test:transfers
npm run test:billpay
npm run test:overview

# Open the latest HTML report
npm run report
```

The module scripts run their corresponding spec files. Tests run sequentially because the public demo may rate-limit parallel requests. The HTML and JSON reports are generated under `playwright-report/` and `test-results/`; these directories are git-ignored.

## Bill-payment verification

The 2026-11-29 bill-payment verification confirmed that a successful payment deducts the account balance and adds an account-activity entry. The full 39-case execution snapshot is documented in [Execution Report](docs/EXECUTION_REPORT.md).
