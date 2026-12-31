import { auditService } from '../services/auditService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export const listAuditLogs = async (req, res, next) => {
  try {
    const { action, entityType, userId, page, limit } = req.query;
    const result = await auditService.list({ action, entityType, userId, page, limit });

    return ApiResponse.success(res, {
      message: 'Audit logs retrieved successfully',
      data: result.logs,
      meta: {
        page: result.currentPage,
        limit: parseInt(limit || 20, 10),
        totalRecords: result.totalRecords,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};
