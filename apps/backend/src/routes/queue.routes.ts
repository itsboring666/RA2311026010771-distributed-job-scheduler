import { Router } from 'express';
import { QueueController } from '../controllers/queue.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { createQueueSchema, updateQueueSchema, getQueuesSchema } from '../schemas/queue.schema';

const router = Router({ mergeParams: true });
const queueController = new QueueController();

router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Queues
 *   description: Queue management API (BullMQ)
 */

/**
 * @swagger
 * /api/projects/{projectId}/queues/health:
 *   get:
 *     summary: Get overall queue and Redis health
 *     tags: [Queues]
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
 *         description: Health status
 */
router.get(
  '/health', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  queueController.getQueueHealth
);

/**
 * @swagger
 * /api/projects/{projectId}/queues:
 *   post:
 *     summary: Create a new queue
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               priority:
 *                 type: integer
 *               concurrency:
 *                 type: integer
 *               retryPolicy:
 *                 type: string
 *                 enum: [fixed, exponential]
 *               maxAttempts:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Queue created
 */
router.post(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  validateRequest(createQueueSchema), 
  queueController.createQueue
);

/**
 * @swagger
 * /api/projects/{projectId}/queues:
 *   get:
 *     summary: List queues in a project
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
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
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of queues
 */
router.get(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  validateRequest(getQueuesSchema), 
  queueController.getQueues
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}:
 *   get:
 *     summary: Get queue details
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: queueId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Queue details
 */
router.get(
  '/:queueId', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  queueController.getQueueDetails
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}:
 *   put:
 *     summary: Update queue config
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: queueId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               priority:
 *                 type: integer
 *               concurrency:
 *                 type: integer
 *               retryPolicy:
 *                 type: string
 *                 enum: [fixed, exponential]
 *               maxAttempts:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Queue updated
 */
router.put(
  '/:queueId', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  validateRequest(updateQueueSchema), 
  queueController.updateQueue
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/pause:
 *   post:
 *     summary: Pause a queue
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: queueId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Queue paused
 */
router.post(
  '/:queueId/pause', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  queueController.pauseQueue
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/resume:
 *   post:
 *     summary: Resume a queue
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: queueId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Queue resumed
 */
router.post(
  '/:queueId/resume', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  queueController.resumeQueue
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/stats:
 *   get:
 *     summary: Get BullMQ queue statistics
 *     tags: [Queues]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: queueId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: BullMQ statistics
 */
router.get(
  '/:queueId/stats', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  queueController.getQueueStats
);

export default router;
