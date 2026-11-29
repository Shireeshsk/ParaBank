# ParaBank QA Test Case Specification

**Application URL:** `https://parabank.parasoft.com/parabank/index.htm`  
**Automation Framework:** Playwright + JavaScript (Page Object Model)  

This document lists the positive, negative, boundary, and edge-case scenarios covered across five ParaBank workflows. Defect IDs refer to dated observations in [DEFECT_REPORT.md](./DEFECT_REPORT.md); because the public demo changes, a historical finding may now be resolved or need retesting. `test.fail()` is used only for cases currently expected to fail against the observed application behavior.

---

## Module 1: User Registration and Login (`tests/registration-login.spec.js`)

| Test ID | Type | Title | Preconditions | Steps | Expected Result | Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **REG-01** | Positive | Successful user registration with all valid fields | User on `register.htm` | 1. Fill all required fields + optional phone with unique username (<=20 chars).<br>2. Enter matching password & confirm.<br>3. Click **Register**. | Welcome heading `Welcome <username>`, confirmation `"Your account was created successfully. You are now logged in."`, left nav displays `Welcome <First> <Last>` and **Log Out** link. | - |
| **REG-02** | Positive | Successful registration omitting optional Phone # | User on `register.htm` | 1. Fill all required fields; leave **Phone #** blank.<br>2. Click **Register**. | Registration succeeds without error; Phone # is confirmed optional. | - |
| **REG-03** | Boundary | Username length boundary (20 chars valid vs 24+ chars) | User on `register.htm` | 1. Register unique 20-char username -> verify success.<br>2. Register unique 24-char username -> observe response. | 20-char username succeeds. 24+ char username should either succeed or show max-length validation (currently misreported as duplicate username). | `DEF-02` |
| **REG-04** | Negative | Empty registration form submission | User on `register.htm` | 1. Leave all fields blank.<br>2. Click **Register**. | 10 required-field validation errors shown (First Name, Last Name, Address, City, State, Zip Code, SSN, Username, Password, Confirm). | - |
| **REG-05** | Negative | Registration with mismatched password confirmation | User on `register.htm` | 1. Fill valid fields.<br>2. Enter different values in Password and Confirm.<br>3. Click **Register**. | Error `"Passwords did not match."` displayed; user is not registered/logged in. | - |
| **REG-06** | Negative | Registration with duplicate username | Existing registered user | 1. Logout.<br>2. Fill registration form using existing username.<br>3. Click **Register**. | Error `"This username already exists."` displayed under username field. | - |
| **LOG-01** | Positive | Valid login and logout workflow | Registered user exists | 1. Navigate to `index.htm`.<br>2. Enter valid username & password.<br>3. Click **Log In**.<br>4. Click **Log Out**. | Login navigates to `overview.htm` and displays Accounts Overview table; Logout returns to `index.htm` with Customer Login panel visible. | - |
| **LOG-02** | Negative | Login with empty credentials | User on `index.htm` | 1. Leave username & password blank.<br>2. Click **Log In**. | Error page `Error!` displays `"Please enter a username and password."`. | - |
| **LOG-03** | Negative | Login with invalid username/password | User on `index.htm` | 1. Enter non-existent username and wrong password.<br>2. Click **Log In**. | Should remain on login / display `"The username and password could not be verified."` (currently throws internal error on `overview.htm`). | `DEF-01` |
| **LKP-01** | Positive / Security | Forgot Login Info with valid customer details | Registered user exists | 1. Go to `lookup.htm`.<br>2. Enter matching First/Last Name, Address, SSN.<br>3. Click **Find My Login Info**. | Lookup locates user; **Defect:** exposes plaintext password and auto-logs user in without password verification. | `DEF-03` |
| **LKP-02** | Negative | Forgot Login Info with empty or unknown customer info | User on `lookup.htm` | 1. Submit empty form -> verify 7 required-field errors.<br>2. Submit non-existent customer details. | Empty shows 7 required errors; unknown customer displays `"The customer information provided could not be found."`. | - |
| **SEC-01** | Edge / Security | Direct access to protected URLs while unauthenticated | Logged out | 1. Navigate directly to `overview.htm`, `transfer.htm`, `billpay.htm`. | Should redirect to login page rather than showing `"An internal error has occurred and has been logged."`. | `DEF-04` |

---

## Module 2: Bank Account Creation (`tests/account-creation.spec.js`)

| Test ID | Type | Title | Preconditions | Steps | Expected Result | Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **ACC-01** | Positive | Open new CHECKING account | Authenticated user with `$515.50` initial checking account | 1. Navigate to `openaccount.htm`.<br>2. Select Type `CHECKING` (`0`) and source account.<br>3. Click **Open New Account**. | `"Account Opened!"` displayed with clickable `#newAccountId`. Overview shows new account with `$100.00`, source decreased by `$100.00`, and Total preserved (`$515.50`). | - |
| **ACC-02** | Positive | Open new SAVINGS account | Authenticated user | 1. Navigate to `openaccount.htm`.<br>2. Select Type `SAVINGS` (`1`) and source account.<br>3. Click **Open New Account**. | New SAVINGS account created (`$100.00` balance); clicking `#newAccountId` opens `activity.htm?id=<id>` showing Type `SAVINGS`. | - |
| **ACC-03** | Edge | Open multiple accounts sequentially and verify Total balance invariant | Authenticated user | 1. Open CHECKING account.<br>2. Open SAVINGS account.<br>3. Verify `overview.htm`. | 3 accounts listed; each new account holds `$100.00`, original holds `$315.50`, and `Total` equals `$515.50`. | - |
| **ACC-04** | Negative / Boundary | Attempt to open account when source account balance is below `$100.00` minimum | User with source account drained below `$100.00` (e.g. negative via transfer) | 1. Transfer `$500.00` out of source account so balance is `< $100.00`.<br>2. Navigate to `openaccount.htm` and try opening a new `SAVINGS` account from that source. | Should be blocked with insufficient funds error per minimum `$100.00` deposit rule (currently succeeds and deepens overdraft). | `DEF-05` |

---

## Module 3: Fund Transfers (`tests/fund-transfers.spec.js`)

| Test ID | Type | Title | Preconditions | Steps | Expected Result | Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TRF-01** | Positive | Successful transfer between two accounts | Authenticated user with 2 accounts (Source `$415.50`, Dest `$100.00`) | 1. Navigate to `transfer.htm`.<br>2. Enter `50.00`, select Source -> Dest.<br>3. Click **Transfer**. | `"Transfer Complete!"` confirms `$50.00` transferred; Overview shows Source `$365.50` and Dest `$150.00`; Activity shows Debit/Credit entries. | - |
| **TRF-02** | Boundary | Minimum positive cent transfer (`0.01`) updates balances accurately | Authenticated user with 2 accounts | 1. Transfer `0.01` from primary to secondary account.<br>2. Open `overview.htm`. | Confirmation displays `$0.01` and destination account balance increases to `$100.01`. | - |
| **TRF-02b** | Boundary | 3-decimal transfer (`12.345`) should either validate precision or keep Accounts Overview functional | Authenticated user with 2 accounts | 1. Transfer `12.345` between accounts.<br>2. Navigate to `overview.htm`. | Accounts Overview should display updated balances cleanly (currently breaks `overview.htm` with internal error). | `DEF-13` |
| **TRF-03** | Negative | Transfer with empty or non-numeric amount | Authenticated user with 2 accounts | 1. Submit empty amount.<br>2. Submit `abc` as amount. | Error panel `#showError` is displayed (currently shows generic `"An internal error has occurred..."` instead of inline validation). | `DEF-09` |
| **TRF-04** | Negative | Transfer with negative amount (`-25`) | Authenticated user with 2 accounts | 1. Enter `-25` in Amount.<br>2. Click **Transfer**. | Transfer must be rejected with validation error; must NOT reverse funds or credit source account. | `DEF-06` |
| **TRF-05** | Boundary / Negative | Transfer exceeding available account balance (`999999`) | Source account has `$415.50` | 1. Enter `999999` in Amount.<br>2. Click **Transfer**. | Transfer must be rejected with insufficient-funds error; source balance must not become negative. | `DEF-07` |
| **TRF-06** | Edge | Transfer of `$0.00` and transfer to same account | Authenticated user with 2 accounts | 1. Transfer `0` between accounts.<br>2. Transfer `10` with `fromAccountId === toAccountId`. | Zero-amount and self-transfers should be blocked with validation errors. | `DEF-08` |

---

## Module 4: Bill Payments (`tests/bill-payment.spec.js`)

| Test ID | Type | Title | Preconditions | Steps | Expected Result | Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BIL-01** | Positive | Successful bill payment confirmation | Authenticated user on `billpay.htm` | 1. Fill all required payee details, matching Account # (`12345`), and valid amount (`25.50`).<br>2. Click **Send Payment**. | `"Bill Payment Complete"` displays payee name, `$25.50`, and source account ID. | - |
| **BIL-02** | Negative | Empty bill payment form validation | Authenticated user on `billpay.htm` | 1. Click **Send Payment** without entering any fields. | All 9 required-field validation errors displayed (`Payee name`, `Address`, `City`, `State`, `Zip Code`, `Phone number`, `Account number` x2, `The amount cannot be empty.`). | - |
| **BIL-03** | Negative | Mismatched Account # and Verify Account # | Authenticated user on `billpay.htm` | 1. Fill all fields with `payee.accountNumber = 12345` and `verifyAccount = 99999`.<br>2. Click **Send Payment**. | Validation error `"The account numbers do not match."` displayed; payment not sent. | - |
| **BIL-04** | Negative | Non-numeric Payee Account # and Amount | Authenticated user on `billpay.htm` | 1. Enter `abc` in Account # / Verify Account # and `xyz` in Amount.<br>2. Click **Send Payment**. | Displays `"Please enter a valid number."` for account fields and `"Please enter a valid amount."` for amount. | - |
| **BIL-05** | Boundary | Minimum positive cent bill payment (`0.01`) | Authenticated user on `billpay.htm` | 1. Fill valid payee fields with amount `0.01`.<br>2. Click **Send Payment**. | Confirmation displays `"$0.01"` payment to payee. | - |
| **BIL-06** | Positive / Integrity | Bill payment deducts account balance and logs transaction | Authenticated user with `$515.50` balance | 1. Send valid bill payment of `$50.00`.<br>2. Check `overview.htm` balance and `activity.htm` transactions. | Source balance drops to `$465.50` and a Debit transaction appears in Account Activity. User-provided run observed both assertions passing; stale expected-failure annotation removed. | Resolved observation (`DEF-10`) |
| **BIL-07** | Negative / Boundary | Negative (`-10`), zero (`0`), and overdraft (`1000`) bill payments | Authenticated user with `$515.50` balance | 1. Submit `-10`, `0`, and `1000` payments. | All three should be rejected with validation/insufficient-funds errors. | `DEF-11` |

---

## Module 5: Account Overview and Transaction History (`tests/account-overview-history.spec.js`)

| Test ID | Type | Title | Preconditions | Steps | Expected Result | Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OVR-01** | Positive | Accounts Overview displays accurate balances and Total sum | User with 2 accounts and a `$50.00` transfer | 1. Navigate to `overview.htm`.<br>2. Parse all account rows and `Total` row. | Every account displays formatted `$` Balance and Available Amount; sum of account balances equals `Total` (`$515.50`). | - |
| **ACT-01** | Positive | Account Activity details and Debit/Credit ledger entries | User with 2 accounts and `$50.00` transfer | 1. Click source account from `overview.htm` -> verify `activity.htm` header & Debit `$50.00`.<br>2. Open dest account -> verify Credit `$50.00`. | Account ID, Type, Balance, Available Balance match overview; source shows `Funds Transfer Sent` (Debit) and dest shows `Funds Transfer Received` (Credit). | - |
| **ACT-02** | Positive | Filter Account Activity by Transaction Type (`Credit`, `Debit`, `All`) | User with Debit & Credit transactions | 1. On `activity.htm`, select `Credit` -> click **Go**.<br>2. Select `Debit` -> click **Go**.<br>3. Select `All` -> click **Go**. | `Credit` filter displays only Credit rows (or `"No transactions found."` if none); `Debit` shows only Debit rows; `All` restores full list. | - |
| **ACT-03** | Edge | Filter Account Activity by non-active Month displays empty state | User with transactions only in current month | 1. Select a past/other month (e.g., if current month is not January, select `January`, else `February`) -> click **Go**. | Table is empty and `#noTransactions` displays `"No transactions found."`. | - |
| **TXN-01** | Positive | Transaction Detail page displays full metadata | User with at least 1 transaction | 1. Click a transaction link in `activity.htm`.<br>2. Inspect `transaction.htm?id=...`. | Displays matching `Transaction ID`, `Date`, `Description`, `Type`, and `Amount`. | - |
| **FND-01** | Positive | Find Transactions by Transaction ID and by Amount | User with known transfer `$50.00` & Transaction ID | 1. Navigate to `findtrans.htm`.<br>2. Search by exact Transaction ID.<br>3. Search by exact Amount (`50`). | Both searches return the matching transaction row with valid Date, Description, and Debit/Credit amount. | - |
| **FND-02** | Edge / Defect | Find Transactions by amount after a bill payment | User performed Bill Pay `15.25` | 1. Search by Amount `15.25` on `findtrans.htm`. | Matching transaction should render with valid date and description, or a clean empty state; it should not show `NaN-NaN-NaN` / `undefined`. Retest because bill-pay ledger behavior is now observed working. | `DEF-12` (retest) |
