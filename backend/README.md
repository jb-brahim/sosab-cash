# Bank Balance & Cash Flow Monitoring System (Backend)

Private financial monitoring REST API designed for a business owner (Boss/Viewer) and his accountant (Comptable/Administrator) to monitor bank accounts, cash flow, transfers, and bank statement reconciliations without relying on manual paper statement reviews.

---

## 1. Architectural Highlights & Financial Integrity

- **Precision-Safe Currency Representation (Tunisian Dinar - TND)**:
  - 1 TND = 1,000 millimes (3 decimal places).
  - **Zero floating-point arithmetic**: All monetary amounts are validated and stored as positive 64-bit integer millimes (`Number.isInteger`).
  - Responses provide both integer millimes (e.g. `125500`) and formatted strings (e.g. `"125.500 TND"`).
- **Dynamic Ledger-Based Balances**:
  - Account balances are dynamically computed from `initialBalance` + active income - active expenses + incoming transfers - outgoing transfers.
  - Balances are never statically stored to eliminate drift when transactions are edited or voided.
  - Supports historical balance computation at any date via `?asOf=YYYY-MM-DD`.
- **Atomic Transfers**:
  - Inter-account transfers atomically produce a `Transfer` document and two paired `Transaction` records (outgoing and incoming).
  - Modifying or voiding a transfer operates on both transaction legs together.
  - Transfers are strictly isolated so they never distort company income or expense reports.
- **Role-Based Access Control (RBAC)**:
  - `admin` (Comptable): Full control over accounts, categories, transactions, transfers, statement reconciliations, user management, and audit logs.
  - `viewer` (Boss): Read-only visibility over dashboard metrics, reports, historical balances, and transaction inquiries.
- **Bank Statement Reconciliation**:
  - Independent verification mechanism comparing official bank statement balances with calculated closing balances.
  - Produces `matched` or `unmatched` status with exact millimes discrepancy calculation without modifying ledger data.
- **Compliance & Immutable Audit Logs**:
  - Tracks user, IP address, timestamp, action type, entity ID, and before/after details for financial events.

---

## 2. Technology Stack

- **Runtime**: Node.js (ES Modules `"type": "module"`)
- **Framework**: Express.js
- **Database**: MongoDB Atlas / MongoDB with Mongoose ODM
- **Authentication**: JWT stored in secure HTTP-only cookies with Authorization Bearer header fallback
- **Security**: Helmet, Express Rate Limit, CORS, Bcrypt password hashing
- **Validation**: Zod schema validation middleware
- **Logging**: Winston logger + Morgan HTTP request logger
- **Testing**: Vitest + Supertest + In-Memory MongoDB (33 automated unit and integration tests)

---

## 3. Project Structure

```text
backend/
├── src/
│   ├── config/
│   │   ├── database.js          # MongoDB connection lifecycle
│   │   └── env.js               # Validated environment configuration
│   ├── controllers/
│   │   ├── accountController.js
│   │   ├── auditLogController.js
│   │   ├── authController.js
│   │   ├── categoryController.js
│   │   ├── dashboardController.js
│   │   ├── reconciliationController.js
│   │   ├── reportController.js
│   │   ├── transactionController.js
│   │   ├── transferController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authenticate.js      # JWT cookie & Bearer extraction
│   │   ├── authorize.js         # RBAC guard (requireAdmin, requireRole)
│   │   ├── errorHandler.js      # Centralized error handler
│   │   ├── rateLimiter.js       # IP rate limiting
│   │   └── validateRequest.js   # Zod request validator
│   ├── models/
│   │   ├── AuditLog.js
│   │   ├── BankAccount.js
│   │   ├── BankReconciliation.js
│   │   ├── Category.js
│   │   ├── Transaction.js
│   │   ├── Transfer.js
│   │   └── User.js
│   ├── routes/
│   │   ├── accountRoutes.js
│   │   ├── auditLogRoutes.js
│   │   ├── authRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── reconciliationRoutes.js
│   │   ├── reportRoutes.js
│   │   ├── transactionRoutes.js
│   │   ├── transferRoutes.js
│   │   └── userRoutes.js
│   ├── scripts/
│   │   └── seedAdmin.js         # Idempotent seeding script
│   ├── services/
│   │   ├── auditService.js
│   │   ├── balanceService.js
│   │   ├── dashboardService.js
│   │   ├── reconciliationService.js
│   │   ├── reportService.js
│   │   └── transferService.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── dateHelpers.js
│   │   ├── logger.js
│   │   └── moneyHelpers.js
│   ├── app.js
│   └── server.js
├── tests/
│   ├── audit.test.js
│   ├── auth.test.js
│   ├── health.test.js
│   ├── reconciliation.test.js
│   ├── reports.test.js
│   ├── setup.js
│   ├── transactions.test.js
│   └── transfers.test.js
├── .env.example
├── package.json
└── README.md
```

---

## 4. Getting Started

### Prerequisites

- Node.js (v18.x or v20.x LTS)
- MongoDB instance (MongoDB Atlas URI or local MongoDB)

### Installation

1. Enter the `backend` directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```

### Seed Initial Accounts & Users

Run the automated seed script to provision the default administrator, boss viewer, 2 bank accounts, and standard income/expense categories:
```bash
npm run seed
```

### Running the Server

- Development mode (with nodemon):
  ```bash
  npm run dev
  ```
- Production mode:
  ```bash
  npm start
  ```

### Running Tests

Execute the full Vitest suite (33 automated test cases covering auth, security, transactions, transfers, reporting, reconciliation, and audit logs):
```bash
npm test
```

---

## 5. API Reference (`/api/v1`)

### Authentication
- `POST /api/v1/auth/login` — Login with username and password. Sets HTTP-only cookie and returns JWT.
- `POST /api/v1/auth/logout` — Clears authentication cookie.
- `GET /api/v1/auth/me` — Returns current logged-in user details.

### Users (Admin only)
- `GET /api/v1/users` — List users.
- `POST /api/v1/users` — Create user (`role: "admin" | "viewer"`).
- `GET /api/v1/users/:id` — Get user details.
- `PATCH /api/v1/users/:id` — Update user.
- `PATCH /api/v1/users/:id/deactivate` — Deactivate user (cannot deactivate oneself or last admin).

### Bank Accounts
- `GET /api/v1/accounts` — List bank accounts with real-time calculated balances.
- `GET /api/v1/accounts/:id` — Get specific bank account with calculated balance.
- `POST /api/v1/accounts` (Admin only) — Create a new bank account.
- `PATCH /api/v1/accounts/:id` (Admin only) — Update account details or initial balance.
- `GET /api/v1/accounts/:id/balance` — Get current balance.
- `GET /api/v1/accounts/:id/balance?asOf=YYYY-MM-DD` — Get historical balance as of date.

### Categories
- `GET /api/v1/categories?type=income|expense` — List categories.
- `POST /api/v1/categories` (Admin only) — Create category.
- `PATCH /api/v1/categories/:id` (Admin only) — Update category.
- `PATCH /api/v1/categories/:id/deactivate` (Admin only) — Deactivate category.

### Transactions
- `GET /api/v1/transactions` — List transactions with pagination & filters:
  - Query params: `accountId`, `type`, `category`, `startDate`, `endDate`, `month`, `year`, `status`, `search`, `page`, `limit`, `sortBy`, `sortOrder`.
- `GET /api/v1/transactions/:id` — Get transaction details.
- `POST /api/v1/transactions` (Admin only) — Add income or expense transaction.
  - Body: `{ accountId, type: "income" | "expense", amount: integerMillimes, date, category, description, reference, notes }`
- `PATCH /api/v1/transactions/:id` (Admin only) — Modify an existing active transaction.
- `PATCH /api/v1/transactions/:id/void` (Admin only) — Cancel/void transaction with `voidReason`.

### Inter-Account Transfers
- `POST /api/v1/transfers` (Admin only) — Execute atomic transfer between the two bank accounts.
  - Body: `{ fromAccountId, toAccountId, amount: integerMillimes, date, description, reference }`
- `GET /api/v1/transfers` — List transfer records.
- `GET /api/v1/transfers/:id` — Get transfer details.
- `PATCH /api/v1/transfers/:id` (Admin only) — Update transfer amount or date (propagates to both legs).
- `PATCH /api/v1/transfers/:id/void` (Admin only) — Void transfer and both legs with `voidReason`.

### Dashboard
- `GET /api/v1/dashboard/summary?year=YYYY&month=M&accountId=optional`
  - Returns total company balance, individual account balances, current month income, expenses, net cash flow, previous month metrics, percentage/absolute deltas, and 5 recent transactions.
- `GET /api/v1/dashboard/monthly-chart?year=YYYY`
  - Returns 12-month array with monthly income, expenses, and net cash flow ready for frontend charts.
- `GET /api/v1/dashboard/account-comparison`
  - Returns account balances and percentage share of total company cash.

### Monthly & Yearly Reports
- `GET /api/v1/reports/monthly?year=YYYY&month=MM&accountId=optional`
  - Consolidated report containing opening balance, closing balance, income, expenses, net cash flow, transaction counts, account breakdowns, and category breakdowns.
- `GET /api/v1/reports/yearly?year=YYYY`
  - Consolidated 12-month annual summary.

### Bank Statement Reconciliation
- `GET /api/v1/reconciliations/check?accountId=...&year=YYYY&month=M&closingStatementBalance=millimes`
  - Real-time comparison check calculating discrepancy (`difference = calculatedClosing - closingStatementBalance`). Returns `status: "matched" | "unmatched"`.
- `POST /api/v1/reconciliations` (Admin only) — Save verified monthly reconciliation record.
- `GET /api/v1/reconciliations` — List reconciliation history.
- `GET /api/v1/reconciliations/:id` — Get reconciliation details.
- `PATCH /api/v1/reconciliations/:id` (Admin only) — Update reconciliation notes or statement balance.

### Audit Logs (Admin only)
- `GET /api/v1/audit-logs` — Inspect audit trail with filters: `action`, `entityType`, `userId`, `page`, `limit`.

---

## 6. Ubuntu VPS Production Deployment Guide

### 1. Server Prerequisites
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### 2. Application Deployment
```bash
cd /var/www
git clone <repository_url> bank-backend
cd bank-backend/backend
npm install --omit=dev
cp .env.example .env
nano .env # Set production MONGODB_URI, JWT_SECRET, secure passwords, and CLIENT_URL
npm run seed
```

### 3. Process Management with PM2
```bash
pm2 start src/server.js --name "bank-api" -i max
pm2 save
pm2 startup
```

### 4. Nginx Reverse Proxy Configuration
Create `/etc/nginx/sites-available/bank-api`:
```nginx
server {
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Enable the site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/bank-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 5. SSL Certificate Setup
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```
