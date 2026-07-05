import { Router } from 'express';
import { JobController } from '../controllers/job.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { createJobSchema, createBatchJobsSchema, getJobsSchema, searchJobsSchema } from '../schemas/job.schema';

const router = Router({ mergeParams: true });
const jobController = new JobController();

router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Jobs
 *   description: Job scheduling and management API
 */

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs:
 *   post:
 *     summary: Enqueue a new job
 *     tags: [Jobs]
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
 *             required:
 *               - type
 *             properties:
 *               type:
 *                 type: string
 *               data:
 *                 type: object
 *               priority:
 *                 type: integer
 *               delay:
 *                 type: integer
 *               cron:
 *                 type: string
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Job created
 */
router.post(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  validateRequest(createJobSchema), 
  jobController.createJob
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/batch:
 *   post:
 *     summary: Enqueue multiple jobs
 *     tags: [Jobs]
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
 *             required:
 *               - jobs
 *             properties:
 *               jobs:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Jobs created
 */
router.post(
  '/batch', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  validateRequest(createBatchJobsSchema), 
  jobController.createBatchJobs
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs:
 *   get:
 *     summary: List and filter jobs
 *     tags: [Jobs]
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
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, ACTIVE, COMPLETED, FAILED, DELAYED, CANCELLED]
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *           description: Comma-separated tags
 *     responses:
 *       200:
 *         description: List of jobs
 */
router.get(
  '/', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  validateRequest(getJobsSchema), 
  jobController.getJobs
);

  /**
   * @swagger
   * /api/projects/{projectId}/queues/{queueId}/jobs/search:
   *   get:
   *     summary: Search jobs by query string
   *     tags: [Jobs]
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
   *       - in: query
   *         name: q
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
   *         description: Search results
   */
  router.get(
    '/search',
    projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']),
    validateRequest(searchJobsSchema),
    jobController.searchJobs
  );

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/{jobId}:
 *   get:
 *     summary: Get job details
 *     tags: [Jobs]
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
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job details
 */
router.get(
  '/:jobId', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  jobController.getJobDetails
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/{jobId}/cancel:
 *   post:
 *     summary: Cancel a job
 *     tags: [Jobs]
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
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job cancelled
 */
router.post(
  '/:jobId/cancel', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  jobController.cancelJob
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/{jobId}/retry:
 *   post:
 *     summary: Retry a failed job
 *     tags: [Jobs]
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
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job retried
 */
router.post(
  '/:jobId/retry', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  jobController.retryJob
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/{jobId}/executions:
 *   get:
 *     summary: Get job execution history
 *     tags: [Jobs]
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
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of job executions
 */
router.get(
  '/:jobId/executions',
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']),
  jobController.getJobExecutions
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/scheduled:
 *   get:
 *     summary: Get scheduled jobs
 *     tags: [Jobs]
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
 *         description: List of scheduled jobs
 */
router.get(
  '/scheduled',
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']),
  jobController.getScheduledJobs
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/recover:
 *   post:
 *     summary: Recover missed scheduled jobs
 *     tags: [Jobs]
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
 *         description: Recovered jobs
 */
router.post(
  '/recover',
  projectRoleMiddleware(['OWNER', 'ADMIN']),
  jobController.recoverMissedJobs
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/{jobId}/pause:
 *   post:
 *     summary: Pause a scheduled job
 *     tags: [Jobs]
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
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job paused
 */
router.post(
  '/:jobId/pause',
  projectRoleMiddleware(['OWNER', 'ADMIN']),
  jobController.pauseScheduledJob
);

/**
 * @swagger
 * /api/projects/{projectId}/queues/{queueId}/jobs/{jobId}/resume:
 *   post:
 *     summary: Resume a paused scheduled job
 *     tags: [Jobs]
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
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Job resumed
 */
router.post(
  '/:jobId/resume',
  projectRoleMiddleware(['OWNER', 'ADMIN']),
  jobController.resumeScheduledJob
);

export default router;
