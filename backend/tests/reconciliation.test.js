import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { BankAccount } from '../src/models/BankAccount.js';
import { Category } from '../src/models/Category.js';
import { Transaction } from '../src/models/Transaction.js';
import { balanceService } from '../src/services/balanceService.js';

describe('Bank Statement Reconciliation Test Suite', () => {
  setupTestDB();

  let adminToken;
  let viewerToken;
  let account;
  let clientPaymentCat;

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

    // 2. Account with 10,000 TND (10,000,000 millimes) initial
    account = await BankAccount.create({
      name: 'Account 1',
      bankName: 'BIAT',
      currency: 'TND',
      initialBalance: 10000000,
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    clientPaymentCat = await Category.create({ name: 'Client Payment', type: 'income' });

    // Jan 15: + 5,000 TND (5,000,000 millimes) -> Expected Jan 31 closing: 15,000,000 millimes
    await Transaction.create({
      accountId: account._id,
      type: 'income',
      amount: 5000000,
      date: new Date('2026-01-15T12:00:00.000Z'),
      category: clientPaymentCat._id,
      description: 'Client Payment Jan',
      createdBy: admin._id,
      status: 'active',
    });
  });

  it('Reconciliation check returns status "matched" when closing balance matches exactly', async () => {
    const res = await request(app)
      .get(
        `/api/v1/reconciliations/check?accountId=${account._id}&year=2026&month=1&closingStatementBalance=15000000`
      )
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.difference).toBe(0);
    expect(res.body.data.status).toBe('matched');
    expect(res.body.data.isExactMatch).toBe(true);
  });

  it('Reconciliation check returns status "unmatched" and detects difference when mismatch occurs', async () => {
    // Statement says 14,000,000 millimes (1,000,000 millimes missing or discrepancy)
    const res = await request(app)
      .get(
        `/api/v1/reconciliations/check?accountId=${account._id}&year=2026&month=1&closingStatementBalance=14000000`
      )
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.difference).toBe(1000000); // 15,000,000 - 14,000,000
    expect(res.body.data.differenceTnd).toBe('1000.000');
    expect(res.body.data.status).toBe('unmatched');
    expect(res.body.data.isExactMatch).toBe(false);
  });

  it('Reconciliation is a verification mechanism and does NOT alter account balance or transactions', async () => {
    // Save an unmatched reconciliation
    const postRes = await request(app)
      .post('/api/v1/reconciliations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        accountId: account._id.toString(),
        month: 1,
        year: 2026,
        openingStatementBalance: 10000000,
        closingStatementBalance: 14000000,
        notes: 'Discrepancy under investigation',
      });

    expect(postRes.status).toBe(201);
    expect(postRes.body.data.status).toBe('unmatched');

    // Account calculated balance must STILL be 15,000,000 millimes (untouched!)
    const bal = await balanceService.calculateAccountBalance(account._id);
    expect(bal.balance).toBe(15000000);
  });

  it('Viewer cannot create or update reconciliation records', async () => {
    const postRes = await request(app)
      .post('/api/v1/reconciliations')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        accountId: account._id.toString(),
        month: 1,
        year: 2026,
        closingStatementBalance: 15000000,
      });

    expect(postRes.status).toBe(403);
  });
});
