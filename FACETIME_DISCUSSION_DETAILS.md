# FaceTime Discussion Details: Church Online Donations Setup
**Meeting Purpose:** Setting up secure, legal, and tax-compliant online donations for Our Lady of Mount Carmel Traditional Catholic Church.  
**Attendees:** Web Developer (Technical Volunteer), Website Coordinator (Friend), and Church Leadership (Pastor and/or Treasurer).

---

## 1. Quick Overview & Boundaries (Read This First)

* **Developer's Role:** External technical friend who writes the website code. The developer does **not** handle church money, does not own the financial accounts, and does not touch bank routing information.
* **Church's Role:** Sole legal owner of the PayPal account, bank accounts, and donation proceeds.
* **Website Coordinator's Role:** Content coordinator for the parish website.

---

## 2. Dangers of Setting This Up Wrong (Why We Need This Meeting)

Before starting, it is crucial that everyone understands why online donations **must** be registered directly by the church and not through an individual's personal account:

> ### 🚨 Danger 1: Personal IRS Tax Bomb (Form 1099-K)
> If a personal PayPal account or individual's Social Security Number (SSN) is used to collect church donations, **the IRS treats all incoming donations as taxable personal income to that individual**. 
> * Example: If the church collects \$30,000 in online donations, the individual will receive an IRS Form 1099-K and could face an unexpected personal tax bill of \$6,000–\$10,000+.
>
> ### 🚨 Danger 2: Loss of Tax Deductions for Parishioners
> Under IRS regulations, donations made to an individual's personal PayPal account or personal cash app are **not legally tax-deductible charitable contributions**. Parishioners who give expecting a tax write-off at the end of the year would not be able to claim it legally.
>
> ### 🚨 Danger 3: Frozen Funds & Account Lockouts
> PayPal algorithms actively flag personal accounts receiving regular, repeated money transfers. If PayPal detects donation-like activity on an unverified personal account, **they will freeze the funds for up to 180 days** pending investigation for anti-money laundering (AML) compliance.
>
> ### 🚨 Danger 4: Charity Law & Fiduciary Violations
> State charity laws and federal non-profit governance strictly prohibit routing or commingling charitable donations through private personal bank accounts or taking unauthorized commissions/cuts from charitable contributions.

---

## 3. Checklist: What the Pastor / Treasurer Must Have Ready for the Call

The Pastor or Treasurer should have these items on hand during the FaceTime call:

- [ ] **Official Legal Entity Name:** Exactly as registered with the IRS or State (e.g., *Our Lady of Mount Carmel Traditional Catholic Church*).
- [ ] **Federal EIN (Employer Identification Number):** The 9-digit federal tax ID of the church (format: `XX-XXXXXXX`).
- [ ] **Official Church Mailing Address & Phone Number.**
- [ ] **Official Church Email Address:** (e.g., `office@...` or `pastor@...`). Do not use a personal developer email.
- [ ] **Church Checking Account Details:**
  - Bank routing number
  - Checking account number
  - (Or a physical voided church check)
- [ ] **Authorized Representative Info (Pastor or Treasurer):**
  - Legal Full Name
  - Date of Birth & Home Address
  - Last 4 digits of SSN (Required by federal banking laws / "Know Your Customer" rules to verify the human representative opening the account). *Note: The account is taxed under the church's EIN, not the pastor's SSN.*
- [ ] **Tax-Exemption Proof (For Charity Processing Discount):**
  - 501(c)(3) determination letter from the IRS, OR
  - Proof of church tax-exempt status (e.g., CMRI directory/group exemption, state religious certificate).
  - A recent bank statement in the church's name (within the last 90 days).

---

## 4. Step-by-Step FaceTime Call Agenda

Walk through these steps together during the call (the Pastor/Treasurer should share their screen or be the one typing in the sensitive info):

### Step 1: Open the Registration Page
* Have the Pastor navigate to: **[https://www.paypal.com/bizsignup](https://www.paypal.com/bizsignup)**
* Select: **Business Account**

### Step 2: Enter Church & Officer Credentials
* Enter the church office email and choose a strong password.
* **Business Type:** Select **Nonprofit Organization** (or *Religious / 501(c)(3)*).
* Enter the **Church EIN** and official legal address.
* Enter the Pastor/Treasurer's contact info as the **Authorized Representative**.

### Step 3: Link the Church Checking Account
* Navigate to **Pay & Get Paid > Banks & Cards > Link a Bank Account**.
* Enter the church's bank routing and account numbers so PayPal can deposit donations directly into the church's bank.

### Step 4: Apply for the PayPal Charity Discount (Saves Money!)
* Standard business transaction rate: `2.89% + $0.49` to `3.49% + $0.49`.
* **PayPal Charity Rate:** Only **`1.99% + $0.49`** per donation.
* Go to: **[https://www.paypal.com/charities](https://www.paypal.com/charities)**
* Upload the church's tax-exempt letter and recent bank statement. PayPal usually verifies this within 2–3 business days.

### Step 5: Delegate Developer Access to You (Safe & Secure)
The church does **not** need to give the developer their bank details or master password. Once the account is created:
1. The Pastor clicks **Settings (Gear Icon) > Account Settings > Manage Users**.
2. Clicks **Add User** and inputs the developer's email address.
3. Grants permission only for:
   - ✅ **Manage Payment Buttons & Links**
   - ✅ **Access APIs / Developer tools**
   - ❌ *Leaves Bank Access, Withdrawals, and Financial Statements unchecked.*

---

## 5. Technical Next Steps (Connecting to the Website)

### *“Once PayPal is legally set up, is it really just linking to it from the HTML?”*

**YES! That is 100% correct.**

Here is the exact technical flow:

1. **PayPal Generates the Link:**
   Inside PayPal's dashboard under **Pay & Get Paid > PayPal Buttons > Donate Button**, PayPal generates a secure, hosted donation URL (or standard link, like `https://www.paypal.com/donate/?hosted_button_id=XXXXXXXXX`).

2. **The Developer Pastes the Link:**
   Open the website template file `templates/donate.html` around line 106 and replace the placeholder URL:
   ```html
   <!-- Replace the href with the Church's actual PayPal link -->
   <a 
       href="https://www.paypal.com/donate/?hosted_button_id=YOUR_BUTTON_ID" 
       target="_blank" 
       rel="noopener noreferrer" 
       class="paypal-action-button" 
       id="paypal-action-button"
   >
       <i class="fab fa-paypal"></i> PayPal & Card Payment Link
   </a>
   ```

3. **That's It! The Website Is Live:**
   * Donors visit the website's `/donate` page.
   * They select their amount and frequency.
   * When they click donate, PayPal securely handles:
     - PayPal account payments.
     - Direct Visa, MasterCard, Discover, and American Express payments without needing a PayPal account.
     - Fraud checks, 256-bit encryption, and PCI compliance.
     - Automated email tax receipts sent directly to the donor.
     - Automatic deposits directly into the church's checking account.

---

## 6. Summary Checklist for the Call

| Item | Status | Owner |
| :--- | :---: | :---: |
| Explain danger of personal accounts & IRS 1099-K | ⬜ | Developer |
| Church EIN & Legal details ready | ⬜ | Pastor / Treasurer |
| Pastor/Treasurer SSN ready for identity check | ⬜ | Pastor / Treasurer |
| Church checking account linked | ⬜ | Pastor / Treasurer |
| Nonprofit 1.99% rate application submitted | ⬜ | Pastor / Treasurer |
| Developer invited as limited secondary user | ⬜ | Pastor / Treasurer |
| PayPal Donate Link created & pasted into `donate.html` | ⬜ | Developer |
| Live donation test completed (\$1 test donation) | ⬜ | Team |
