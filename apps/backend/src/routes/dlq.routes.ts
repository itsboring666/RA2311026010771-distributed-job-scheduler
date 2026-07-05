import { Router } from 'express';
import { DLQController } from '../controllers/dlq.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';

const router = Router({ mergeParams: true });
const dlqController = new DLQController();

router.use(authMiddleware);

/**
 * @swagger
 * /api/projects/{projectId}/dlq:
 *   get:
 *     summary: Get all dead letter jobs for a project
 *     tags: [DLQ]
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
 *         description: List of dead letter jobs
 */
router.get(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  dlqController.getDeadLetterJobs
);

export default router;
