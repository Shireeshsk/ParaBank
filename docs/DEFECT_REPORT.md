# ParaBank Defect Report

**Application Under Test:** ParaBank Demo Application (`https://parabank.parasoft.com/parabank/index.htm`)  
**Environment:** Windows 11, Chromium (Playwright v1.65.1)  
**Test Date:** 2026-11-27  

**Status note (2026-11-29):** This report records historical observations from the dated run above. A later user-provided bill-payment run passed the balance-deduction and account-activity assertions for BIL-06. DEF-10 is therefore treated as resolved in the current suite, and its stale `test.fail()` annotation was removed. DEF-11 and DEF-12, along with the other older findings, have not been retested in that run.

---

## Summary of Discovered Defects

| Defect ID | Severity | Priority | Module | Title |
| :--- | :--- | :--- | :--- | :--- |
| **DEF-01** | High | High | Registration & Login | Invalid login credentials trigger an unhandled internal server error |
| **DEF-02** | Medium | Medium | Registration & Login | Usernames of 24+ characters fail registration with misleading duplicate-username error |
| **DEF-03** | Critical | High | Registration & Login | Customer Lookup ("Forgot login info?") exposes plaintext password and auto-logs in user |
| **DEF-04** | High | Medium | Registration & Login | Direct access to protected pages while unauthenticated renders internal error instead of login redirect |
| **DEF-05** | High | High | Bank Account Creation | Allows opening a new account when source account has insufficient or negative balance |
| **DEF-06** | Critical | Critical | Fund Transfers | Negative transfer amount is accepted and reverses fund flow |
| **DEF-07** | Critical | Critical | Fund Transfers | Overdraft / insufficient funds not blocked during fund transfer |
| **DEF-08** | Medium | Medium | Fund Transfers | Zero-dollar (`$0.00`) and same-account transfers are accepted without validation |
| **DEF-09** | Low | Medium | Fund Transfers | Empty or non-numeric transfer amount displays generic internal error instead of inline validation |
| **DEF-10** | Resolved | - | Bill Payments | Previously reported missing bill-payment balance deduction and activity entry |
| **DEF-11** | Critical | High | Bill Payments | Bill Pay accepts negative (`-$10.00`), zero (`$0.00`), and overdraft (`$1000.00`) amounts |
| **DEF-12** | Medium | Medium | Account Overview & History | Find Transactions by Amount renders malformed `NaN-NaN-NaN` / `undefined` row when Bill Pay / unmatched state is queried |
| **DEF-13** | High | High | Fund Transfers / Overview | Transferring a 3-decimal amount (`12.345`) breaks Accounts Overview (`overview.htm`) with an unhandled internal error |

---

## Detailed Defect Entries

### DEF-01: Invalid login credentials trigger an unhandled internal server error
- **Severity:** High | **Priority:** High  
- **Module:** User Registration and Login (`index.htm` / `login.htm`)
- **Preconditions:** User is on `https://parabank.parasoft.com/parabank/index.htm` and logged out.
- **Steps to Reproduce:**
  1. Enter a non-existent username (e.g., `nonexistent_qa_99999`) and invalid password (`wrongpass`).
  2. Click **Log In**.
- **Expected Result:** User remains on the login page (`login.htm`) and sees a clear authentication error message (e.g., `"The username and password could not be verified."`).
- **Actual Result:** The application navigates to `/parabank/overview.htm` and displays `"An internal error has occurred and has been logged."`.
- **Impact:** Poor UX and exposes unhandled backend exception state on routine failed login attempts.

---

### DEF-02: Usernames of 24+ characters fail registration with misleading duplicate-username error
- **Severity:** Medium | **Priority:** Medium  
- **Module:** User Registration and Login (`register.htm`)
- **Preconditions:** User is on `https://parabank.parasoft.com/parabank/register.htm`.
- **Steps to Reproduce:**
  1. Fill in all required registration fields with valid values.
  2. Enter a brand-new, unique username of 24 or more characters (e.g., 24, 25, 26, or 28 characters).
  3. Click **Register**.
- **Expected Result:** Either the registration succeeds (if within policy) or a clear maximum-length validation error is shown (e.g., `"Username must be 20 characters or fewer."`).
- **Actual Result:** Registration fails and displays `"This username already exists."` even though the username has never been registered. (Usernames of 20–21 characters succeed.)
- **Impact:** Misleads users into thinking unique usernames are taken; likely caused by a database column truncation/SQL exception caught generically as a duplicate key error.

---

### DEF-03: Customer Lookup ("Forgot login info?") exposes plaintext password and auto-logs in user
- **Severity:** Critical | **Priority:** High  
- **Module:** User Registration and Login (`lookup.htm`)
- **Preconditions:** A user account exists with known First Name, Last Name, Address, City, State, Zip Code, and SSN.
- **Steps to Reproduce:**
  1. Navigate to `https://parabank.parasoft.com/parabank/lookup.htm` while logged out.
  2. Enter the user's First Name, Last Name, Street, City, State, Zip Code, and SSN.
  3. Click **Find My Login Info**.
- **Expected Result:** Account recovery should send a secure password-reset link or require secondary verification without displaying plaintext passwords or granting an active authenticated session directly.
- **Actual Result:** The page displays `"Your login information was located successfully. You are now logged in."` along with the **plaintext `Username` and `Password`** on screen, and immediately establishes an authenticated session.
- **Impact:** Severe security vulnerability (CWE-256 / CWE-287): plaintext password storage/exposure and authentication bypass using static PII.

---

### DEF-04: Direct access to protected pages while unauthenticated renders internal error instead of login redirect
- **Severity:** High | **Priority:** Medium  
- **Module:** User Registration and Login (Session Management)
- **Preconditions:** User has no active session (logged out or fresh browser context).
- **Steps to Reproduce:**
  1. Navigate directly to `overview.htm`, `openaccount.htm`, `transfer.htm`, or `billpay.htm`.
- **Expected Result:** User should be redirected to `index.htm` (login page) with an authorization prompt.
- **Actual Result:** The application renders `"Error! An internal error has occurred and has been logged."`.
- **Impact:** Unhandled `NullPointerException` / missing session guard on protected routes.

---

### DEF-05: Allows opening a new account when source account has insufficient or negative balance
- **Severity:** High | **Priority:** High  
- **Module:** Bank Account Creation (`openaccount.htm`)
- **Preconditions:** User is logged in and source account balance is less than the `$100.00` minimum opening deposit (or negative).
- **Steps to Reproduce:**
  1. Navigate to `openaccount.htm` (note the UI states: *"A minimum of $100.00 must be deposited into this account at time of opening."*).
  2. Select `SAVINGS` (or `CHECKING`) and choose a source account whose balance is `< $100.00` or negative.
  3. Click **Open New Account**.
- **Expected Result:** Account creation is blocked with an insufficient-funds validation message.
- **Actual Result:** Account creation succeeds (`"Account Opened! Congratulations, your account is now open."`), further overdrawing the source account.
- **Impact:** Violates stated minimum deposit business rule and allows unbounded negative balances.

---

### DEF-06: Negative transfer amount is accepted and reverses fund flow
- **Severity:** Critical | **Priority:** Critical  
- **Module:** Fund Transfers (`transfer.htm`)
- **Preconditions:** User is logged in with at least two accounts (e.g., Account A and Account B).
- **Steps to Reproduce:**
  1. Navigate to `transfer.htm`.
  2. Enter `-25` in the **Amount** field.
  3. Select Account A as **From account #** and Account B as **To account #**.
  4. Click **Transfer**.
- **Expected Result:** Transfer is rejected with a validation error requiring a positive amount (`> 0`).
- **Actual Result:** Displays `"Transfer Complete! -$25.00 has been transferred from account #A to account #B."` and records a Debit of `-$25.00` on Account A (increasing Account A's balance by `$25.00`).
- **Impact:** Allows unauthorized balance manipulation and breaks accounting invariants.

---

### DEF-07: Overdraft / insufficient funds not blocked during fund transfer
- **Severity:** Critical | **Priority:** Critical  
- **Module:** Fund Transfers (`transfer.htm`)
- **Preconditions:** User is logged in with a source account having `$415.50` balance.
- **Steps to Reproduce:**
  1. Navigate to `transfer.htm`.
  2. Enter `999999` in **Amount**.
  3. Select source and destination accounts and click **Transfer**.
- **Expected Result:** Transfer is rejected due to insufficient funds in the source account.
- **Actual Result:** Transfer succeeds (`"Transfer Complete! $999999.00 has been transferred..."`), driving the source account balance to `-$999,608.50` (`Available Amount: $0.00`).
- **Impact:** Uncontrolled overdraft / infinite money creation in destination accounts.

---

### DEF-08: Zero-dollar (`$0.00`) and same-account transfers are accepted without validation
- **Severity:** Medium | **Priority:** Medium  
- **Module:** Fund Transfers (`transfer.htm`)
- **Preconditions:** User is logged in with at least two accounts.
- **Steps to Reproduce:**
  1. Transfer `0` between two accounts, OR transfer `10` with the same account selected in both **From account #** and **To account #**.
  2. Click **Transfer**.
- **Expected Result:** Both zero-amount transfers and self-transfers (same source and destination account) should be prevented with validation messages.
- **Actual Result:** Both succeed with `"Transfer Complete!"` confirmation messages.
- **Impact:** Pollutes transaction ledger with meaningless/no-op entries.

---

### DEF-09: Empty or non-numeric transfer amount displays generic internal error instead of inline validation
- **Severity:** Low | **Priority:** Medium  
- **Module:** Fund Transfers (`transfer.htm`)
- **Preconditions:** User is logged in and on `transfer.htm`.
- **Steps to Reproduce:**
  1. Leave **Amount** empty or enter non-numeric text (e.g., `abc`).
  2. Click **Transfer**.
- **Expected Result:** Clear client/server validation message such as `"Please enter a valid positive amount."`.
- **Actual Result:** Displays `#showError`: `"Error! An internal error has occurred and has been logged."`.
- **Impact:** Confusing error message for standard input validation failures.

---

### DEF-10: Bill payment balance deduction and activity entry (resolved observation)
- **Historical observation:** The 2026-11-27 run reported a successful confirmation without a balance deduction or activity row.
- **Retest evidence:** In the user's later `npm run test:billpay` run, BIL-06's balance and transaction-history assertions passed. Playwright marked it as a failure only because `test.fail(true)` expected that passing test to fail.
- **Current suite status:** The stale expected-failure annotation has been removed. The test asserts the expected balance change and ledger activity normally.
- **Scope:** This confirms the BIL-06 scenario on that run. It does not establish that every bill-payment amount or account state is valid; see DEF-11 for the separate negative, zero, and overdraft cases, which still need retesting.

---

### DEF-11: Bill Pay accepts negative (`-$10.00`), zero (`$0.00`), and overdraft (`$1000.00`) amounts
- **Severity:** Critical | **Priority:** High  
- **Module:** Bill Payments (`billpay.htm`)
- **Preconditions:** User is logged in with an account having `$515.50` balance.
- **Steps to Reproduce:**
  1. On `billpay.htm`, fill all valid payee details.
  2. Enter `-10`, `0`, or `1000` (exceeding balance) in **Amount**.
  3. Click **Send Payment**.
- **Expected Result:** Negative, zero, and insufficient-funds amounts should be rejected with validation errors.
- **Actual Result:** All three succeed and display `"Bill Payment Complete ... was successful."` (e.g., `$-10.00`, `$0.00`, `$1000.00`).
- **Impact:** Allows invalid financial transactions without amount range or balance checks.

---

### DEF-12: Find Transactions by Amount renders malformed `NaN-NaN-NaN` / `undefined` row when Bill Pay / unmatched state is queried
- **Severity:** Medium | **Priority:** Medium  
- **Module:** Account Overview and Transaction History (`findtrans.htm`)
- **Preconditions:** User performs a Bill Pay (e.g., `$15.25`) or queries an account/amount returning unexpected payload.
- **Steps to Reproduce:**
  1. Perform a Bill Payment of `15.25` from an account.
  2. Navigate to `findtrans.htm`, select the account, enter `15.25` in **Find by Amount**, and click **Find Transactions**.
- **Expected Result:** Either matching transactions render with valid formatted dates and descriptions, or `"No transactions found."` is displayed cleanly.
- **Actual Result:** `#transactionTable` renders a corrupted row with Date `NaN-NaN-NaN` and Transaction `undefined` (and empty Debit/Credit columns).
- **Impact:** Broken UI rendering due to missing null/empty-array check in client-side rendering script.

---

### DEF-13: Transferring a 3-decimal amount (`12.345`) breaks Accounts Overview (`overview.htm`) with an unhandled internal error
- **Severity:** High | **Priority:** High  
- **Module:** Fund Transfers (`transfer.htm`) & Account Overview (`overview.htm`)
- **Preconditions:** User is logged in with at least two accounts.
- **Steps to Reproduce:**
  1. Navigate to `transfer.htm`.
  2. Enter `12.345` in **Amount**, select source and destination accounts, and click **Transfer**.
  3. Observe confirmation (`"$12.35 has been transferred..."`), then navigate to `overview.htm`.
- **Expected Result:** Either input validation restricts transfers to 2 decimal places (`$0.01` precision), or the rounded amount (`$12.35`) is stored cleanly and `overview.htm` displays updated balances.
- **Actual Result:** `overview.htm` fails to load account balances and displays `"Error! An internal error has occurred and has been logged."`.
- **Impact:** A single unvalidated 3-decimal transfer permanently breaks the user's Accounts Overview page for that account state.
