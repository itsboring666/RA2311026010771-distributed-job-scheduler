import { Router } from 'express';
import { StatisticsController } from '../controllers/statistics.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { orgRoleMiddleware } from '../middlewares/org-role.middleware';

const router = Router({ mergeParams: true });
const statisticsController = new StatisticsController();

router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Statistics
 *   description: Organization statistics and audit logs
 */

/**
 * @swagger
 * /api/organizations/{orgId}/statistics:
 *   get:
 *     summary: Get organization statistics
 *     tags: [Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organization statistics
 */
router.get(
  '/', 
  orgRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  statisticsController.getOrganizationStatistics
);

/**
 * @swagger
 * /api/organizations/{orgId}/audit-logs:
 *   get:
 *     summary: Get organization audit logs
 *     tags: [Statistics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of audit logs
 */
router.get(
  '/audit-logs', 
  orgRoleMiddleware(['OWNER', 'ADMIN']), 
  statisticsController.getAuditLogs
);

export default router;
