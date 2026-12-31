import { AuditLog } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

export const auditService = {
  log: async ({ user, action, entityType, entityId, details = {}, req = null }) => {
    try {
      const ipAddress = req
        ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress || ''
        : '';

      await AuditLog.create({
        user: user._id || user,
        action,
        entityType,
        entityId,
        details,
        ipAddress: typeof ipAddress === 'string' ? ipAddress : String(ipAddress),
      });
    } catch (err) {
      // Audit log error should never crash the main transaction, but must be logged
      logger.error(`Failed to record audit log: ${err.message}`, { action, entityType, entityId });
    }
  },

  list: async ({ action, entityType, userId, page = 1, limit = 20 }) => {
    const filter = {};
    if (action) filter.action = action;
    if (entityType) filter.entityType = entityType;
    if (userId) filter.user = userId;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    const [logs, totalRecords] = await Promise.all([
      AuditLog.find(filter)
        .populate('user', 'fullName username role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      totalRecords,
      totalPages: Math.ceil(totalRecords / limitNum),
      currentPage: pageNum,
    };
  },
};
