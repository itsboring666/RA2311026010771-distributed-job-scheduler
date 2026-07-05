import { Router } from 'express';
import { ProjectController } from '../controllers/project.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { orgRoleMiddleware } from '../middlewares/org-role.middleware';
import { projectRoleMiddleware } from '../middlewares/project-role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { 
  createProjectSchema, 
  updateProjectSchema, 
  addProjectMemberSchema, 
  updateProjectMemberRoleSchema, 
  getProjectsSchema 
} from '../schemas/project.schema';

const router = Router({ mergeParams: true }); // Merge params to get orgId from parent router
const projectController = new ProjectController();

// All project routes require authentication
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Projects
 *   description: Project management API
 */

/**
 * @swagger
 * /api/organizations/{orgId}/projects:
 *   post:
 *     summary: Create a new project within an organization
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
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
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Project created successfully
 */
router.post(
  '/', 
  orgRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  validateRequest(createProjectSchema), 
  projectController.createProject
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects:
 *   get:
 *     summary: Get projects in an organization for the current user
 *     tags: [Projects]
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
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of projects
 */
router.get(
  '/', 
  orgRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  validateRequest(getProjectsSchema), 
  projectController.getProjects
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects/{projectId}:
 *   get:
 *     summary: Get project details
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project details
 */
router.get(
  '/:projectId', 
  projectRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  projectController.getProjectDetails
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects/{projectId}:
 *   put:
 *     summary: Update project details
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Project updated
 */
router.put(
  '/:projectId', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  validateRequest(updateProjectSchema), 
  projectController.updateProject
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects/{projectId}:
 *   delete:
 *     summary: Soft delete a project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project deleted
 */
router.delete(
  '/:projectId', 
  projectRoleMiddleware(['OWNER']), 
  projectController.deleteProject
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects/{projectId}/members:
 *   post:
 *     summary: Add a member to the project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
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
 *               - email
 *               - role
 *             properties:
 *               email:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [ADMIN, MEMBER]
 *     responses:
 *       201:
 *         description: Member added successfully
 */
router.post(
  '/:projectId/members', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  validateRequest(addProjectMemberSchema), 
  projectController.addMember
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects/{projectId}/members/{userId}:
 *   put:
 *     summary: Update a project member's role
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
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
 *               - role
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [OWNER, ADMIN, MEMBER]
 *     responses:
 *       200:
 *         description: Member role updated
 */
router.put(
  '/:projectId/members/:userId', 
  projectRoleMiddleware(['OWNER']), 
  validateRequest(updateProjectMemberRoleSchema), 
  projectController.updateMemberRole
);

/**
 * @swagger
 * /api/organizations/{orgId}/projects/{projectId}/members/{userId}:
 *   delete:
 *     summary: Remove a member from the project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Member removed
 */
router.delete(
  '/:projectId/members/:userId', 
  projectRoleMiddleware(['OWNER', 'ADMIN']), 
  projectController.removeMember
);

export default router;
