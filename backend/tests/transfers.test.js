import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';
import { BankAccount } from '../src/models/BankAccount.js';
import { Category } from '../src/models/Category.js';
import { balanceService } from '../src/services/balanceService.js';

describe('Atomic Inter-Account Transfers Test Suite', () => {
  setupTestDB();

  let adminToken;
  let viewerToken;
  let account1;
  let account2;

  beforeEach(async () => {
    // 1. Create Users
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

    // Login users
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'Admin123!' });
    adminToken = adminRes.body.data.token;

    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'viewer', password: 'Viewer123!' });
    viewerToken = viewerRes.body.data.token;

    // 2. Create Accounts: Account 1 (10,000 TND = 10,000,000 millimes), Account 2 (5,000 TND = 5,000,000 millimes)
    account1 = await BankAccount.create({
      name: 'Account 1',
      bankName: 'BIAT',
      currency: 'TND',
      initialBalance: 10000000,
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });

    account2 = await BankAccount.create({
      name: 'Account 2',
      bankName: 'Attijari',
      currency: 'TND',
      initialBalance: 5000000,
      initialBalanceDate: new Date('2026-01-01T00:00:00.000Z'),
    });
  });

  describe('Transfer Execution & Impact', () => {
    it('Transfer decreases source and increases destination account correctly', async () => {
      // Transfer 2,000 TND (2,000,000 millimes) from Account 1 to Account 2
      const res = await request(app)
        .post('/api/v1/transfers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fromAccountId: account1._id.toString(),
          toAccountId: account2._id.toString(),
          amount: 2000000,
          date: '2026-01-15T10:00:00.000Z',
          description: 'Funding Account 2',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      // Check Account 1: 10,000,000 - 2,000,000 = 8,000,000 millimes
      const bal1 = await balanceService.calculateAccountBalance(account1._id);
      expect(bal1.balance).toBe(8000000);
      expect(bal1.balanceTnd).toBe('8000.000');

      // Check Account 2: 5,000,000 + 2,000,000 = 7,000,000 millimes
      const bal2 = await balanceService.calculateAccountBalance(account2._id);
      expect(bal2.balance).toBe(7000000);
      expect(bal2.balanceTnd).toBe('7000.000');

      // Total company balance must remain exactly 15,000,000 millimes
      const total = await balanceService.calculateTotalBalance();
      expect(total.totalBalance).toBe(15000000);
      expect(total.totalBalanceTnd).toBe('15000.000');
    });

    it('Voiding a transfer restores balances on both accounts', async () => {
      // Create transfer of 3,000,000 millimes
      const createRes = await request(app)
        .post('/api/v1/transfers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fromAccountId: account1._id.toString(),
          toAccountId: account2._id.toString(),
          amount: 3000000,
          date: '2026-01-15T10:00:00.000Z',
          description: 'Transfer to void',
        });

      const transferId = createRes.body.data._id;

      // Void the transfer
      const voidRes = await request(app)
        .patch(`/api/v1/transfers/${transferId}/void`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ voidReason: 'Cancelled by bank' });

      expect(voidRes.status).toBe(200);

      // Balances should be restored to initial values
      const bal1 = await balanceService.calculateAccountBalance(account1._id);
      expect(bal1.balance).toBe(10000000);

      const bal2 = await balanceService.calculateAccountBalance(account2._id);
      expect(bal2.balance).toBe(5000000);
    });

    it('Rejects transfer between the same account', async () => {
      const res = await request(app)
        .post('/api/v1/transfers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fromAccountId: account1._id.toString(),
          toAccountId: account1._id.toString(),
          amount: 1000000,
          date: '2026-01-15T10:00:00.000Z',
          description: 'Self transfer',
        });

      expect(res.status).toBe(400);
    });

    it('Viewer cannot initiate a transfer', async () => {
      const res = await request(app)
        .post('/api/v1/transfers')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          fromAccountId: account1._id.toString(),
          toAccountId: account2._id.toString(),
          amount: 1000000,
          date: '2026-01-15T10:00:00.000Z',
          description: 'Viewer transfer',
        });

      expect(res.status).toBe(403);
    });
  });
});
