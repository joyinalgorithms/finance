# Finance Tracker

A minimalist, high-contrast personal finance, loan liability, and allocation tracking web application designed for multi-account management, custom physical card visuals, and disciplined envelope budgeting in Philippine Pesos (₱).

Requires a FastAPI backend, a PostgreSQL database, and Node.js for the Vite frontend.

---

## Overview

**Finance Tracker** bridges liquid banking, credit facilities, Buy Now Pay Later (BNPL) installment lines, and loan amortizations into an account-specific finance ledger stored in PostgreSQL. It features a responsive layout with full Dark Mode support, a modern Light Color Palette for data visualizations, and upcoming due date reminders so you never miss a payment deadline.

---

## Run Locally

Install Node.js, Python, and PostgreSQL first. Create a PostgreSQL database named `finance_tracker`, then from the project directory:

```powershell
npm install
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and set `DATABASE_URL` to your PostgreSQL connection string. Run the migration:

```powershell
npm run db:migrate
```

Start the backend and frontend in two separate PowerShell terminals, both opened in the project directory. In the first terminal:

```powershell
python -m uvicorn server.main:app --reload --host 127.0.0.1 --port 8000
```

In the second terminal:

```powershell
npm run dev
```

Open the Vite URL printed in the second terminal (usually `http://localhost:5173/`). The frontend proxies `/api` requests to FastAPI on port 8000. You can also open `http://127.0.0.1:8000/docs` to explore the API. Finance records are stored per account in PostgreSQL; the browser keeps only your display theme.

---

## Key Capabilities & Features

### 1. Interactive Dashboard Analytics & Core Widgets
- **Take-home Income**: Period income tracking (e.g. ₱11,200.00).
- **Total Spent**: Live expenditure tracking and proportion (e.g. ₱2,000.00 · 18% of income).
- **Total Saved**: Real-time savings rate tracker (e.g. ₱0.00 · 0%).
- **Remaining Surplus**: Unallocated liquid funds (e.g. ₱9,200.00).
- Savings are counted from expenses categorized as **Savings & Investments**; remaining surplus is income minus spending and those savings contributions.
- **Financial Score Widget**:
  - Dynamically computed from budget adherence, savings rate, and emergency coverage (e.g. **47 / 100 · Needs Work**).
  - Visual sub-metric bars for Savings Rate (0%), Spending Rate (18%), and Budget Adherence (100%).
- **Emergency Fund Benchmark Widget**:
  - Based on your designated emergency wallet (e.g. **MariBank** ₱1,120.00 of ₱12,000.00 target · 9%).
  - Tracks average monthly expenses (₱2,000.00) and emergency runway coverage (**0.6 months**).
  - Benchmark gap indicator (**₱10,880.00**) with inline target editor.
  - Visual protective shield status banner.
- **Spending Insights Widget**:
  - 🏷️ **Category Insight**: Identifies your highest spending category (e.g. Health at ₱2,000.00 · 100% of spend).
  - 🛍️ **Highest Single Expense**: Identifies your biggest outflow (e.g. Mama Lab for Thyroid at ₱2,000.00).
  - 📅 **Peak Spending Day**: Detects which day of the week incurred highest spend (e.g. Wednesday at ₱2,000.00).
- **Debt, Lent & Credit Ratio Widget**:
  - Compares what you owe against money expected back.
  - Net Position: Net ₱6,346.07 (Debt: ₱0.00, Credit: ₱6,346.07, Lent: ₱0.00).
  - Visual scale indicator (₱0, ₱2k, ₱4k, ₱6k, ₱8k).
- **Due Payment Reminder Widget**:
  - Tracks overdue and next-14-day loan and BNPL installments.
- **Liability Tracking**: Active loan balances, BNPL balances, and card-account balances are included automatically; settings capture other credit liabilities, other debt, and money lent.
- **Remaining Budgets Widget**:
  - Animated, interactive cards per allocation envelope showing allocated amount, spent amount, and remaining budget with hover actions to log expenses directly.
- **Budget vs. Used Comparison**:
  - Side-by-side bar chart showing budget allocated versus actual money consumed per envelope.
- **Monthly Overview & Savings Growth Charts**:
  - Grouped bars for Income vs. Expenses vs. Saved.
  - Cumulative savings progression curve.

---

### 2. Safe Plan Editing & Immutable History Safeguards
- **Data Integrity Protection Active**: Income plans cannot be permanently deleted. This prevents orphaning recorded expenses or losing budget allocation linkage.
- **Full Plan Editing**: Users can safely edit period salary, additional income, envelope names, percentages, PhP targets, and bank destination assignments at any time. All historical expense linkages remain intact.
- **Audit Table**: Shows all past saved periods with a permanent retention badge and quick "Edit Plan" action.

---

### 3. Physical Card Mockups in Fund Sources
- Authentic vector logos for **MariBank, Maya, GCash, Landbank, BDO Unibank, Metrobank, BPI, GoTyme Bank, UnionBank**, and cash.
- Realistic card mockups with gold EMV chip, contactless emblem, and real-time available balance.
- Card image photo support via codebase (`source.cardImageUrl`) with automatic luxury fallback textures.
- Bank, e-wallet, cash, and credit-card accounts are tracked separately. Credit-card accounts store the outstanding amount owed and credit limit; available credit is derived from those values.
- If one provider offers both debit and credit products, add a separate account for each product (for example, **MariBank Debit** and **MariBank Credit Card**). Credit-card purchases increase the card balance; paying the card from a cash account is a transfer that reduces both cash and the amount owed, not a second expense.
- Previously recorded credit-card expenses are not replayed into a new card balance. Enter the current amount owed as the card's starting balance, and exclude that same balance from the manual **Other credit liabilities** setting to avoid double-counting.

---

### 4. Loans & Buy Now Pay Later (BNPL) Systems
- **Credit Card Spending**: Payment method choices show only matching accounts. Purchases reduce available credit and increase the outstanding card balance; card payments are recorded as transfers from a cash, bank, or e-wallet account.
- **Loans View**: Track Pag-IBIG MPL, SSS Salary Loan, BDO Personal Loan, etc., with monthly amortization and direct payment from fund sources. Payments apply estimated monthly interest (annual rate ÷ 12) before reducing principal; verify this estimate against your lender's statement.
- **BNPL in Add Expense**: Support for SPayLater, Maya PayLater, Billease, and LazPayLater with installment terms from 1 to 12 months. Paying an installment updates the account balance and available limit; the final payment adjusts for cent rounding.
