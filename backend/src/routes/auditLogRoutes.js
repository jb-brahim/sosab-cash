import express from 'express';
import { listAuditLogs } from '../controllers/auditLogController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';

const router = express.Router();

// Audit logs are strictly admin only and read-only
router.use(authenticate, requireAdmin);

router.get('/', listAuditLogs);

export default router;
