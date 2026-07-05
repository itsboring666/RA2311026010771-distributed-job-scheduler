import { Router } from 'express';
import { LogController } from '../controllers/log.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';

const router = Router({ mergeParams: true });
const logController = new LogController();

router.use(authMiddleware);

/**
 * @swagger
 * /api/projects/{projectId}/logs:
 *   get:
 *     summary: Get all execution logs for a project
 *     tags: [Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of job execution logs
 */
router.get(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  logController.getExecutionLogs
);

export default router;
