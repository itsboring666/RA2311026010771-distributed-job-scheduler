import { Router } from 'express';
import { StatisticsController } from '../controllers/statistics.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';

const router = Router({ mergeParams: true });
const statisticsController = new StatisticsController();

router.use(authMiddleware);

/**
 * @swagger
 * /api/projects/{projectId}/statistics:
 *   get:
 *     summary: Get project statistics
 *     tags: [Statistics]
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
 *         description: Project statistics
 */
router.get(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  statisticsController.getProjectStatistics
);

export default router;
