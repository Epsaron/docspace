import { Router } from 'express';
import { listUsers, searchUsers } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.get('/', listUsers);
router.get('/search', searchUsers);

export default router;
