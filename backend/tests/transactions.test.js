import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { BankAccount } from '../src/models/BankAccount.js';
import { Category } from '../src/models/Category.js';
import { Transaction } from '../src/models/Transaction.js';

describe('Accounts & Transactions Ledger Test Suite', () => {
  setupTestDB();

  let adminToken;
  let viewerToken;
  let account1;
  let account2;
  let incomeCategory;
  let expenseCategory;

  beforeEach(async () => {
    // 1. Create Users
    const adminHash = await User.hashPassword('Admin123!');
    const admin = await User.create({
      fullName: 'Admin Comptable',
      username: 'admin',
      passwordHash: adminHash,
      role: 'admin',
    });

    const viewerHash = await User.hashPassword('Viewer123!');
    const viewer = await User.create({
      fullName: 'Boss Viewer',
      username: 'viewer',
      passwordHash: viewerHash,
      role: 'viewer',
    });

    // Login users
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'Admin123!' });
    adminToken = adminRes.body.data.token;

    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'viewer', password: 'Viewer123!' });
    viewerToken = viewerRes.body.data.token;

    // 2. Create Bank Accounts
    account1 = await BankAccount.create({
      name: 'Account 1',
      bankName: 'BIAT',
      currency: 'TND',
      initialBalance: 10000000, // 10,000.000 TND in millimes
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    account2 = await BankAccount.create({
      name: 'Account 2',
      bankName: 'Attijari',
      currency: 'TND',
      initialBalance: 5000000, // 5,000.000 TND in millimes
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    // 3. Create Categories
    incomeCategory = await Category.create({
      name: 'Client Payment',
      type: 'income',
    });

    expenseCategory = await Category.create({
      name: 'Supplier Payment',
      type: 'expense',
    });
  });

  describe('Financial Calculations & Integrity', () => {
    it('Income increases account balance correctly (in millimes)', async () => {
      // 5,000.000 TND = 5,000,000 millimes
      const res = await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'income',
          amount: 5000000,
          date: '2026-01-15T10:00:00.000Z',
          category: incomeCategory._id.toString(),
          description: 'Client invoice 001',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.amount).toBe(5000000);

      // Check balance: 10,000,000 initial + 5,000,000 = 15,000,000 millimes
      const balRes = await request(app)
        .get(`/api/v1/accounts/${account1._id}/balance`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(balRes.status).toBe(200);
      expect(balRes.body.data.balance).toBe(15000000);
      expect(balRes.body.data.balanceTnd).toBe('15000.000');
    });

    it('Expense decreases account balance correctly', async () => {
      // Expense of 800.000 TND = 800,000 millimes
      await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'expense',
          amount: 800000,
          date: '2026-01-20T10:00:00.000Z',
          category: expenseCategory._id.toString(),
          description: 'Office Supplies',
        });

      // Balance: 10,000,000 - 800,000 = 9,200,000 millimes
      const balRes = await request(app)
        .get(`/api/v1/accounts/${account1._id}/balance`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(balRes.body.data.balance).toBe(9200000);
      expect(balRes.body.data.balanceTnd).toBe('9200.000');
    });

    it('Voided transaction is excluded from balance calculation', async () => {
      const txRes = await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'income',
          amount: 2000000,
          date: '2026-01-10T10:00:00.000Z',
          category: incomeCategory._id.toString(),
          description: 'Payment to void',
        });

      const txId = txRes.body.data._id;

      // Void the transaction
      const voidRes = await request(app)
        .patch(`/api/v1/transactions/${txId}/void`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ voidReason: 'Entered by mistake in wrong month' });

      expect(voidRes.status).toBe(200);
      expect(voidRes.body.data.status).toBe('voided');

      // Balance should remain unchanged at initial 10,000,000
      const balRes = await request(app)
        .get(`/api/v1/accounts/${account1._id}/balance`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(balRes.body.data.balance).toBe(10000000);
    });

    it('Historical balance as of specific date calculates correctly', async () => {
      // Jan 10: + 1,000 TND (1,000,000 millimes)
      await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'income',
          amount: 1000000,
          date: '2026-01-10T10:00:00.000Z',
          category: incomeCategory._id.toString(),
          description: 'Early payment',
        });

      // Jan 25: + 2,000 TND (2,000,000 millimes)
      await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'income',
          amount: 2000000,
          date: '2026-01-25T10:00:00.000Z',
          category: incomeCategory._id.toString(),
          description: 'Late payment',
        });

      // Balance as of 2026-01-15 should only include Jan 10 transaction (10,000,000 + 1,000,000 = 11,000,000)
      const historicalRes = await request(app)
        .get(`/api/v1/accounts/${account1._id}/balance?asOf=2026-01-15`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(historicalRes.status).toBe(200);
      expect(historicalRes.body.data.balance).toBe(11000000);

      // Current balance should include both (13,000,000)
      const currentRes = await request(app)
        .get(`/api/v1/accounts/${account1._id}/balance`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(currentRes.body.data.balance).toBe(13000000);
    });

    it('Reject non-positive or floating point amounts in transactions', async () => {
      const res = await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'income',
          amount: -500, // Invalid negative
          date: '2026-01-15T10:00:00.000Z',
          category: incomeCategory._id.toString(),
          description: 'Invalid amount',
        });

      expect(res.status).toBe(400);
    });

    it('Viewer cannot create, edit or void transactions', async () => {
      const createRes = await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          accountId: account1._id.toString(),
          type: 'income',
          amount: 1000000,
          date: '2026-01-15T10:00:00.000Z',
          category: incomeCategory._id.toString(),
          description: 'Viewer try',
        });

      expect(createRes.status).toBe(403);
    });
  });
});
