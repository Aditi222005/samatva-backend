import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import {
    getPublishedBlogs,
    trackBlogView,
    trackBlogLike,
    getApprovedTestimonials,
    trackSiteVisit,
} from './controllers/publicController.js';
import { apiLimiter } from './middleware/rateLimiter.js';

const app = express();

// Trust first reverse proxy (required for accurate IP detection in express-rate-limit)
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// Cross-Origin Resource Sharing — credentials: true allows httpOnly cookies from frontend
app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        credentials: true,
    })
);

// Request body & cookie parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// General rate limiter on all API routes
app.use('/api', apiLimiter);

// Health check endpoint
app.get('/api/v1/health', (req, res) => {
    return res.status(200).json({
        success: true,
        status: 'ok',
        service: 'samatva-backend',
        timestamp: new Date().toISOString(),
    });
});

// Mount feature routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/admin', adminRoutes);

// Direct public aliases required by frontend views
app.get('/api/v1/blogs', getPublishedBlogs);
app.post('/api/v1/blogs/:id/view', trackBlogView);
app.post('/api/v1/blogs/:id/like', trackBlogLike);
app.get('/api/v1/testimonials', getApprovedTestimonials);
app.post('/api/v1/visits', trackSiteVisit);

// 404 handler for unmatched routes
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found.`,
    });
});

// Global error-handling middleware (4 parameters required by Express)
app.use((err, req, res, next) => {
    console.error('Unhandled application error:', err);

    const statusCode = err.statusCode || 500;
    const message =
        process.env.NODE_ENV === 'production' && statusCode === 500
            ? 'Internal server error.'
            : err.message || 'Internal server error.';

    return res.status(statusCode).json({
        success: false,
        message,
    });
});

export default app;
