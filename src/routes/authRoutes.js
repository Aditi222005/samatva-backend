import { Router } from 'express';
import {
    adminLogin,
    getAdminSession,
    getAdminProfile,
    verifyNotesPin,
    adminLogout,
} from '../controllers/authController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { loginLimiter, pinLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public admin auth endpoints
router.get('/admin/session', getAdminSession);
router.post('/admin/login', loginLimiter, adminLogin);
router.post('/admin/logout', adminLogout);

// Protected admin endpoints (requires valid samatva_admin_token cookie)
router.get('/admin/me', requireAdmin, getAdminProfile);
router.post('/admin/verify-notes-pin', requireAdmin, pinLimiter, verifyNotesPin);

export default router;
