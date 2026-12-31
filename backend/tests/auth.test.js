import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { setupTestDB } from './setup.js';
import { User } from '../src/models/User.js';

describe('Auth & RBAC Test Suite', () => {
  setupTestDB();

  let adminToken;
  let viewerToken;
  let adminId;
  let viewerId;

  beforeEach(async () => {
    // Seed an admin and a viewer
    const adminHash = await User.hashPassword('AdminPass123!');
    const admin = await User.create({
      fullName: 'Test Admin',
      username: 'admin',
      passwordHash: adminHash,
      role: 'admin',
      isActive: true,
    });
    adminId = admin._id.toString();

    const viewerHash = await User.hashPassword('ViewerPass123!');
    const viewer = await User.create({
      fullName: 'Test Viewer',
      username: 'viewer',
      passwordHash: viewerHash,
      role: 'viewer',
      isActive: true,
    });
    viewerId = viewer._id.toString();

    // Login admin
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'admin', password: 'AdminPass123!' });
    adminToken = adminRes.body.data.token;

    // Login viewer
    const viewerRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'viewer', password: 'ViewerPass123!' });
    viewerToken = viewerRes.body.data.token;
  });

  describe('Authentication', () => {
    it('should login admin with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: 'admin', password: 'AdminPass123!' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.role).toBe('admin');
    });

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: 'admin', password: 'WrongPassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject deactivated account', async () => {
      await User.findByIdAndUpdate(viewerId, { isActive: false });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ username: 'viewer', password: 'ViewerPass123!' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/v1/auth/me should return current user', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.username).toBe('admin');
    });

    it('should reject unauthenticated request to /auth/me', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });
  });

  describe('RBAC & User Management', () => {
    it('Admin can list users', async () => {
      const res = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
    });

    it('Viewer CANNOT list users (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Admin can create a new user', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'New User',
          username: 'newuser',
          password: 'Password123!',
          role: 'viewer',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.username).toBe('newuser');
    });

    it('Viewer CANNOT create users', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          fullName: 'Hacker',
          username: 'hacker',
          password: 'Password123!',
          role: 'admin',
        });

      expect(res.status).toBe(403);
    });

    it('Admin cannot deactivate the last admin', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${adminId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(400);
    });

    it('Admin cannot deactivate themselves via deactivate endpoint', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${adminId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
    });

    it('Admin can deactivate viewer', async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${viewerId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const updated = await User.findById(viewerId);
      expect(updated.isActive).toBe(false);
    });
  });
});
