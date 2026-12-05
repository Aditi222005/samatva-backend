import { Router } from 'express';
import {
    getServices,
    getPublishedBlogs,
    trackBlogView,
    trackBlogLike,
    trackSiteVisit,
    getApprovedTestimonials,
    createBooking,
    submitFeedback,
    createCollaboration,
} from '../controllers/publicController.js';

const router = Router();

router.get('/services', getServices);
router.get('/blogs', getPublishedBlogs);
router.post('/blogs/:id/view', trackBlogView);
router.post('/blogs/:id/like', trackBlogLike);
router.post('/visit', trackSiteVisit);
router.get('/testimonials', getApprovedTestimonials);

router.post('/bookings', createBooking);
router.post('/feedback', submitFeedback);
router.post('/collaborations', createCollaboration);

export default router;
