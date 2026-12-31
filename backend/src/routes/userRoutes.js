import express from 'express';
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deactivateUser,
  deleteUser,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireAdmin } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { createUserSchema, updateUserSchema } from '../validators/authValidators.js';

const router = express.Router();

// All user management routes require admin role
router.use(authenticate, requireAdmin);

router.get('/', listUsers);
router.post('/', validateRequest(createUserSchema), createUser);
router.get('/:id', getUserById);
router.patch('/:id', validateRequest(updateUserSchema), updateUser);
router.patch('/:id/deactivate', deactivateUser);
router.delete('/:id', deleteUser);

export default router;
