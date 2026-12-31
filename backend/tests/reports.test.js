import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { BankAccount } from '../src/models/BankAccount.js';
import { Category } from '../src/models/Category.js';
import { Transaction } from '../src/models/Transaction.js';

describe('Dashboard and Financial Reports Test Suite', () => {
  setupTestDB();

  let adminToken;
  let viewerToken;
  let account1;
  let account2;
  let clientPaymentCat;
  let supplierCat;

  beforeEach(async () => {
    // 1. Users
    const adminHash = await User.hashPassword('Admin123!');
    const admin = await User.create({
      fullName: 'Admin Comptable',
      username: 'admin',
      passwordHash: adminHash,
      role: 'admin',
    });

    const viewerHash = await User.hashPassword('Viewer123!');
    await User.create({
      fullName: 'Boss Viewer',
      username: 'viewer',
      passwordHash: viewerHash,
      role: 'viewer',
    });

    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'Admin123!' });
    adminToken = adminRes.body.data.token;

    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'viewer', password: 'Viewer123!' });
    viewerToken = viewerRes.body.data.token;

    // 2. Accounts
    account1 = await BankAccount.create({
      name: 'Account 1',
      bankName: 'BIAT',
      currency: 'TND',
      initialBalance: 10000000, // 10,000 TND
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    account2 = await BankAccount.create({
      name: 'Account 2',
      bankName: 'Attijari',
      currency: 'TND',
      initialBalance: 5000000, // 5,000 TND
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    // 3. Categories
    clientPaymentCat = await Category.create({ name: 'Client Payment', type: 'income' });
    supplierCat = await Category.create({ name: 'Supplier Payment', type: 'expense' });

    // 4. Create financial records for January 2026
    // Income: 6,000 TND (6,000,000 millimes)
    await Transaction.create({
      accountId: account1._id,
      type: 'income',
      amount: 6000000,
      date: new Date('2026-01-10T12:00:00.000Z'),
      category: clientPaymentCat._id,
      description: 'January Client Invoice',
      createdBy: admin._id,
      status: 'active',
    });

    // Expense: 2,000 TND (2,000,000 millimes)
    await Transaction.create({
      accountId: account1._id,
      type: 'expense',
      amount: 2000000,
      date: new Date('2026-01-20T12:00:00.000Z'),
      category: supplierCat._id,
      description: 'January Supplier Payment',
      createdBy: admin._id,
      status: 'active',
    });
  });

  it('Dashboard summary calculates monthly income, expenses, and net correctly for viewer', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/summary?year=2026&month=1')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const summary = res.body.data;
    // Current month income = 6,000,000 millimes (6,000.000 TND)
    expect(summary.currentMonth.income).toBe(6000000);
    expect(summary.currentMonth.incomeTnd).toBe('6000.000');

    // Current month expenses = 2,000,000 millimes (2,000.000 TND)
    expect(summary.currentMonth.expenses).toBe(2000000);
    expect(summary.currentMonth.expensesTnd).toBe('2000.000');

    // Net cash flow = 4,000,000 millimes (4,000.000 TND)
    expect(summary.currentMonth.netCashFlow).toBe(4000000);
    expect(summary.currentMonth.netCashFlowTnd).toBe('4000.000');

    // Total balance: Account 1 (10,000 + 4,000 = 14,000 TND) + Account 2 (5,000 TND) = 19,000 TND (19,000,000 millimes)
    expect(summary.balances.totalBalance).toBe(19000000);
    expect(summary.balances.totalBalanceTnd).toBe('19000.000');
  });

  it('Monthly report aggregates opening, closing, and category breakdowns', async () => {
    const res = await request(app)
      .get('/api/v1/reports/monthly?year=2026&month=1')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    const report = res.body.data;

    // Combined opening balance = 15,000,000 millimes
    expect(report.combined.openingBalance).toBe(15000000);
    // Combined closing balance = 19,000,000 millimes
    expect(report.combined.closingBalance).toBe(19000000);
    // Combined net = 4,000,000 millimes
    expect(report.combined.netMovement).toBe(4000000);

    // Categories array
    expect(report.categories.length).toBeGreaterThan(0);
    const clientEntry = report.categories.find((c) => c.categoryName === 'Client Payment');
    expect(clientEntry).toBeDefined();
    expect(clientEntry.totalAmount).toBe(6000000);
  });

  it('Monthly chart returns 12 months with January populated', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/monthly-chart?year=2026')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.months.length).toBe(12);

    const jan = res.body.data.months[0];
    expect(jan.month).toBe(1);
    expect(jan.income).toBe(6000000);
    expect(jan.expense).toBe(2000000);
    expect(jan.net).toBe(4000000);
  });
});
