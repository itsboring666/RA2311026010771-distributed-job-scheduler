import { Router } from 'express';
import { OrganizationController } from '../controllers/organization.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { orgRoleMiddleware } from '../middlewares/org-role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { 
  createOrganizationSchema, 
  addMemberSchema, 
  updateMemberRoleSchema, 
  getOrganizationsSchema 
} from '../schemas/organization.schema';

const router = Router();
const organizationController = new OrganizationController();

// All organization routes require authentication
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   name: Organizations
 *   description: Organization management API
 */

/**
 * @swagger
 * /api/organizations:
 *   post:
 *     summary: Create a new organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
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
 *     responses:
 *       201:
 *         description: Organization created successfully
 */
router.post(
  '/', 
  validateRequest(createOrganizationSchema), 
  organizationController.createOrganization
);

/**
 * @swagger
 * /api/organizations:
 *   get:
 *     summary: Get organizations for the current user
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for organization name
 *     responses:
 *       200:
 *         description: List of organizations
 */
router.get(
  '/', 
  validateRequest(getOrganizationsSchema), 
  organizationController.getOrganizations
);

/**
 * @swagger
 * /api/organizations/{orgId}:
 *   get:
 *     summary: Get organization details (must be a member)
 *     tags: [Organizations]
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
 *         description: Organization details
 */
router.get(
  '/:orgId', 
  orgRoleMiddleware(['OWNER', 'ADMIN', 'MEMBER']), 
  organizationController.getOrganizationDetails
);

/**
 * @swagger
 * /api/organizations/{orgId}:
 *   delete:
 *     summary: Soft delete an organization (Owner only)
 *     tags: [Organizations]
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
 *         description: Organization deleted
 */
router.delete(
  '/:orgId', 
  orgRoleMiddleware(['OWNER']), 
  organizationController.deleteOrganization
);

/**
 * @swagger
 * /api/organizations/{orgId}/members:
 *   post:
 *     summary: Add/Invite a member to the organization
 *     tags: [Organizations]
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
  '/:orgId/members', 
  orgRoleMiddleware(['OWNER', 'ADMIN']), 
  validateRequest(addMemberSchema), 
  organizationController.addMember
);

/**
 * @swagger
 * /api/organizations/{orgId}/members/{userId}:
 *   put:
 *     summary: Update a member's role
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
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
  '/:orgId/members/:userId', 
  orgRoleMiddleware(['OWNER']), 
  validateRequest(updateMemberRoleSchema), 
  organizationController.updateMemberRole
);

/**
 * @swagger
 * /api/organizations/{orgId}/members/{userId}:
 *   delete:
 *     summary: Remove a member from the organization
 *     tags: [Organizations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orgId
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
  '/:orgId/members/:userId', 
  orgRoleMiddleware(['OWNER', 'ADMIN']), 
  organizationController.removeMember
);

export default router;
