import { Router } from 'express';
import { WorkerController } from '../controllers/worker.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';

const router = Router({ mergeParams: true });
const workerController = new WorkerController();

router.use(authMiddleware);

/**
 * @swagger
 * /api/projects/{projectId}/workers:
 *   get:
 *     summary: Get all worker nodes for a project
 *     tags: [Workers]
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
 *         description: List of worker nodes
 */
router.get(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  workerController.getWorkersByProject
);

export default router;
