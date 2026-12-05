import { Router } from 'express';
import { requireAdmin, requireNotesVault } from '../middleware/authMiddleware.js';
import {
    getDashboardOverview,
    getAppointments,
    updateAppointment,
    getAdminBlogs,
    createBlog,
    updateBlog,
    deleteBlog,
    getAdminTestimonials,
    createAdminTestimonial,
    updateTestimonialApproval,
    deleteTestimonial,
    getCollaborations,
    updateCollaborationStatus,
    getClinicalNotes,
    createClinicalNote,
    deleteClinicalNote,
} from '../controllers/adminController.js';

const router = Router();

// Every admin route requires a valid admin session cookie
router.use(requireAdmin);

router.get('/overview', getDashboardOverview);

router.get('/appointments', getAppointments);
router.patch('/appointments/:id', updateAppointment);

router.get('/blogs', getAdminBlogs);
router.post('/blogs', createBlog);
router.patch('/blogs/:id', updateBlog);
router.delete('/blogs/:id', deleteBlog);

router.get('/testimonials', getAdminTestimonials);
router.post('/testimonials', createAdminTestimonial);
router.patch('/testimonials/:id', updateTestimonialApproval);
router.delete('/testimonials/:id', deleteTestimonial);

router.get('/collaborations', getCollaborations);
router.patch('/collaborations/:id', updateCollaborationStatus);

// Clinical Notes Vault routes also require the 15-minute 6-digit PIN cookie
router.get('/clinical-notes', requireNotesVault, getClinicalNotes);
router.post('/clinical-notes', requireNotesVault, createClinicalNote);
router.delete('/clinical-notes/:id', requireNotesVault, deleteClinicalNote);

export default router;
