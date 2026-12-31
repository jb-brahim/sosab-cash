import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { BankAccount } from '../src/models/BankAccount.js';
import { Category } from '../src/models/Category.js';
import { AuditLog } from '../src/models/AuditLog.js';

describe('Audit Log & Compliance Test Suite', () => {
  setupTestDB();

  let adminToken;
  let viewerToken;
  let account;
  let incomeCategory;

  beforeEach(async () => {
    // 1. Users
    const adminHash = await User.hashPassword('Admin123!');
    await User.create({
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

    account = await BankAccount.create({
      name: 'Account 1',
      bankName: 'BIAT',
      currency: 'TND',
      initialBalance: 10000000,
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    incomeCategory = await Category.create({ name: 'Client Payment', type: 'income' });
  });

  it('Transaction creation creates an immutable audit log entry', async () => {
    await request(app)
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        accountId: account._id.toString(),
        type: 'income',
        amount: 3000000,
        date: '2026-01-15T10:00:00.000Z',
        category: incomeCategory._id.toString(),
        description: 'Payment audited',
      });

    const logs = await AuditLog.find({ action: 'TRANSACTION_CREATE' });
    expect(logs.length).toBe(1);
    expect(logs[0].entityType).toBe('Transaction');
    expect(logs[0].details.amount).toBe(3000000);
  });

  it('Admin can list audit logs with pagination', async () => {
    // Create a transaction to trigger an audit entry
    await request(app)
      .post('/api/v1/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        accountId: account._id.toString(),
        type: 'income',
        amount: 2500000,
        date: '2026-01-15T10:00:00.000Z',
        category: incomeCategory._id.toString(),
        description: 'Audited listing test',
      });

    const res = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.meta).toBeDefined();
    expect(res.body.meta.totalRecords).toBeGreaterThan(0);
  });

  it('Viewer CANNOT access audit logs (403 Forbidden)', async () => {
    const res = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
