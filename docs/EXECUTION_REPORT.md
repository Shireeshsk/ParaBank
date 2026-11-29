# ParaBank QA Automation — Test Execution Report

**Application Under Test:** `https://parabank.parasoft.com/parabank/`  
**Execution Timestamp:** `2026-11-27T18:12:29.370Z`  
**Browser / Project:** Chromium (`Desktop Chrome`)  
**Playwright Version:** `1.65.1`  
**Execution Mode:** Sequential (`workers: 1`, `retries: 0`)  
**Total Duration:** `220.4s` (~`3.7m`)  

> **Baseline run:** The full-suite results below are from 2026-11-27. ParaBank is a live demo and findings may change; see the dated verification summary below for the current bill-payment result.

## Later targeted bill-payment run

The bill-payment suite was run on 2026-11-29. BIL-06's balance deduction and account-activity assertions passed. Seven bill-payment cases were executed.

| Case | Observed result | Notes |
| :--- | :--- | :--- |
| BIL-01 through BIL-05 | Passed | Validation, confirmation, and boundary scenarios |
| BIL-06 | Assertions passed | Account balance deduction and ledger entry verified |
| BIL-07 | Expected failure | The negative `-10` payment was accepted; zero and overdraft values are not exercised by this automated case |

The full-suite figures and per-test durations below remain the original 2026-11-27 snapshot, not a claim about the current live site.

---

## Executive Summary

| Metric | Count |
| :--- | :---: |
| **Total Tests Executed** | **39** |
| **Passed (Requirement Verified)** | **26** |
| **Expected Failures (Documented Application Defects)** | **13** |
| **Unexpected Failures** | **0** |
| **Flaky / Skipped** | **0** |
| **Suite Exit Code** | **0 (All assertions behaved as expected)** |

> **Baseline note:** The 13 expected failures reflect the application's behavior in the 2026-11-27 run. DEF-10 was subsequently verified as resolved; see [DEFECT_REPORT.md](./DEFECT_REPORT.md) for finding status.

---

## Results by Module

| Module | Spec File | Total | Passed | Expected Fail (Defect) | Unexpected Fail |
| :--- | :--- | :---: | :---: | :---: | :---: |
| 1. User Registration & Login | `tests/registration-login.spec.js` | 13 | 9 | 4 (`DEF-01`..`DEF-04`) | 0 |
| 2. Bank Account Creation | `tests/account-creation.spec.js` | 4 | 3 | 1 (`DEF-05`) | 0 |
| 3. Fund Transfers | `tests/fund-transfers.spec.js` | 8 | 3 | 5 (`DEF-06`..`DEF-09`, `DEF-13`) | 0 |
| 4. Bill Payments | `tests/bill-payment.spec.js` | 7 | 5 | 2 (`DEF-10`, `DEF-11`) | 0 |
| 5. Account Overview & Transaction History | `tests/account-overview-history.spec.js` | 7 | 6 | 1 (`DEF-12`) | 0 |
| **Total** | | **39** | **26** | **13** | **0** |

---

## Detailed Test Results

### Module 1: User Registration and Login (`tests/registration-login.spec.js`)

| Test Case | Outcome | Duration | Notes |
| :--- | :--- | :---: | :--- |
| `REG-01 [Positive]: Register new user with all valid fields` | Passed | 2.1s | Verified welcome heading, confirmation, left nav, logout link |
| `REG-02 [Positive]: Register new user omitting optional Phone # field` | Passed | 1.6s | Phone # confirmed optional |
| `REG-03 [Boundary]: Username of 20 characters succeeds` | Passed | 1.6s | Accepted 20-char unique username |
| `REG-03b [Boundary / DEF-02]: Unique username of 25 characters should not be misreported as duplicate` | Expected Fail | 3.2s | Reproduces `DEF-02` (`"This username already exists."`) |
| `REG-04 [Negative]: Empty registration form displays all 10 required field errors` | Passed | 2.2s | Verified all 10 field error messages |
| `REG-05 [Negative]: Registration fails when password and confirmation do not match` | Passed | 2.2s | Verified `"Passwords did not match."` |
| `REG-06 [Negative]: Registration rejects duplicate username` | Passed | 3.5s | Verified `"This username already exists."` |
| `LOG-01 [Positive]: Valid login navigates to Accounts Overview and logout ends session` | Passed | 4.2s | Verified login, overview load, and logout |
| `LOG-02 [Negative]: Empty login submission displays validation error` | Passed | 1.6s | Verified `"Please enter a username and password."` |
| `LOG-03 [Negative / DEF-01]: Invalid credentials should return auth error instead of internal server error` | Expected Fail | 3.3s | Reproduces `DEF-01` (`overview.htm` internal error) |
| `LKP-01 [Security / DEF-03]: Customer lookup should not expose plaintext password or auto-authenticate` | Expected Fail | 3.9s | Reproduces `DEF-03` (plaintext password + auto-login) |
| `LKP-02 [Negative]: Customer lookup validates empty fields and handles unknown customer` | Passed | 2.5s | Verified 7 required errors & unknown customer message |
| `SEC-01 [Edge / DEF-04]: Direct navigation to protected page when logged out should redirect to login` | Expected Fail | 2.2s | Reproduces `DEF-04` (internal error instead of redirect) |

### Module 2: Bank Account Creation (`tests/account-creation.spec.js`)

| Test Case | Outcome | Duration | Notes |
| :--- | :--- | :---: | :--- |
| `ACC-01 [Positive]: Open a new CHECKING account and verify $100 minimum deposit transfer` | Passed | 8.8s | Verified `$100.00` deposit & preserved Total |
| `ACC-02 [Positive]: Open a new SAVINGS account and verify account type on Activity page` | Passed | 9.0s | Verified `SAVINGS` type and `$100.00` balance |
| `ACC-03 [Edge]: Open multiple accounts sequentially and verify Total balance invariant` | Passed | 6.6s | Verified 3 accounts & exact Total sum |
| `ACC-04 [Negative / Boundary / DEF-05]: Opening new account when source balance is below $100 should be blocked` | Expected Fail | 13.4s | Reproduces `DEF-05` (allows opening below `$100.00` min) |

### Module 3: Fund Transfers (`tests/fund-transfers.spec.js`)

| Test Case | Outcome | Duration | Notes |
| :--- | :--- | :---: | :--- |
| `TRF-01 [Positive]: Valid transfer updates both account balances and records Debit/Credit entries` | Passed | 9.2s | Verified confirmation, balances, and Debit/Credit rows |
| `TRF-02 [Boundary]: Minimum cent transfer ($0.01) updates balances accurately` | Passed | 6.7s | Verified `$0.01` transfer & updated destination balance |
| `TRF-02b [Boundary / DEF-13]: 3-decimal transfer (12.345) should not break Accounts Overview` | Expected Fail | 8.4s | Reproduces `DEF-13` (`overview.htm` internal error) |
| `TRF-03 [Negative]: Empty and non-numeric transfer amounts fail to complete transfer` | Passed | 6.4s | Verified `#showError` shown & `#showResult` hidden |
| `TRF-03b [Negative / DEF-09]: Non-numeric transfer amount should display clear validation message instead of internal error` | Expected Fail | 6.2s | Reproduces `DEF-09` (generic internal error text) |
| `TRF-04 [Negative / DEF-06]: Negative transfer amount (-25) should be rejected` | Expected Fail | 6.9s | Reproduces `DEF-06` (accepts `-$25.00` transfer) |
| `TRF-05 [Boundary / Negative / DEF-07]: Transfer exceeding account balance (overdraft) should be rejected` | Expected Fail | 6.4s | Reproduces `DEF-07` (allows `$999,999.00` overdraft) |
| `TRF-06 [Edge / DEF-08]: Zero-amount transfer and same-account self-transfer should be rejected` | Expected Fail | 6.4s | Reproduces `DEF-08` (accepts `$0.00` & self-transfer) |

### Module 4: Bill Payments (`tests/bill-payment.spec.js`)

| Test Case | Outcome | Duration | Notes |
| :--- | :--- | :---: | :--- |
| `BIL-01 [Positive]: Valid bill payment displays confirmation with payee, amount, and source account` | Passed | 3.5s | Verified `"Bill Payment Complete"` confirmation |
| `BIL-02 [Negative]: Empty bill pay submission shows all 9 required field errors` | Passed | 3.5s | Verified all 9 field validation messages |
| `BIL-03 [Negative]: Mismatched Account # and Verify Account # shows mismatch error` | Passed | 3.0s | Verified `"The account numbers do not match."` |
| `BIL-04 [Negative]: Non-numeric Payee Account # and Amount show numeric validation errors` | Passed | 2.8s | Verified numeric validation messages |
| `BIL-05 [Boundary]: Minimum positive cent bill payment ($0.01) succeeds` | Passed | 3.6s | Verified `$0.01` confirmation |
| `BIL-06 [Critical / DEF-10]: Bill payment should deduct account balance and record transaction in Account Activity` | Expected Fail (baseline) | 4.4s | 2026-11-27 baseline; balance and account-activity assertions passed in the 2026-11-29 verification |
| `BIL-07 [Negative / Boundary / DEF-11]: Negative (-10), zero (0), and overdraft (1000) bill payments should be rejected` | Expected Fail | 4.4s | The automated case submits `-10`; the app accepts it. Zero and overdraft values are not exercised by this case. |

### Module 5: Account Overview and Transaction History (`tests/account-overview-history.spec.js`)

| Test Case | Outcome | Duration | Notes |
| :--- | :--- | :---: | :--- |
| `OVR-01 [Positive]: Accounts Overview displays accurate balances and Total sum across accounts` | Passed | 14.5s | Verified account balances and Total invariant |
| `ACT-01 [Positive]: Account Activity shows account metadata and Debit/Credit ledger entries` | Passed | 10.7s | Verified Account ID, Type, Debit & Credit entries |
| `ACT-02 [Positive]: Filter Account Activity by Transaction Type (Credit, Debit, All)` | Passed | 10.7s | Verified Credit, Debit, and All filtering |
| `ACT-03 [Edge]: Filtering Account Activity by an inactive Month displays "No transactions found."` | Passed | 7.2s | Verified empty state message |
| `TXN-01 [Positive]: Transaction Detail page displays matching ID, Date, Description, Type, and Amount` | Passed | 7.1s | Verified transaction drill-down metadata |
| `FND-01 [Positive]: Find Transactions locates transaction by Transaction ID and by Amount` | Passed | 8.6s | Verified lookup by ID and by Amount |
| `FND-02 [Edge / DEF-12]: Find Transactions by Amount after Bill Pay should not render malformed NaN-NaN-NaN rows` | Expected Fail | 6.7s | Reproduces `DEF-12` (`NaN-NaN-NaN` / `undefined` row) |

---

## Generated Artifacts

- **Playwright HTML Report:** `playwright-report/index.html` (view locally via `npm run report`)
- **Playwright JSON Report:** `test-results/results.json`
