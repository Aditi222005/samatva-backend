import pool from '../config/db.js';
import {
    bookingSchema,
    feedbackSchema,
    collaborationSchema,
} from '../utils/validators.js';

// GET /api/v1/public/services
export const getServices = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, slug, title, short_title AS "shortTitle", audience, description,
                    highlights, image_url AS "imageUrl", accent_color AS "accentColor"
             FROM services
             WHERE is_active = TRUE
             ORDER BY display_order ASC, created_at ASC`
        );
        return res.status(200).json({ success: true, services: rows });
    } catch (error) {
        console.error('Get services error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/blogs & GET /api/v1/public/blogs
export const getPublishedBlogs = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, slug, title, category, read_time AS "readTime", excerpt,
                    highlight_phrase AS "highlightPhrase", content,
                    published_at AS "publishedAt",
                    views_count AS "viewsCount",
                    likes_count AS "likesCount",
                    comments_count AS "commentsCount"
             FROM blogs
             WHERE is_published = TRUE
             ORDER BY published_at DESC NULLS LAST, created_at DESC`
        );
        return res.status(200).json({ success: true, blogs: rows });
    } catch (error) {
        console.error('Get published blogs error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/blogs/:id/view
export const trackBlogView = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE blogs
             SET views_count = views_count + 1
             WHERE id = $1 AND is_published = TRUE
             RETURNING id, views_count AS "viewsCount"`,
            [req.params.id]
        );
        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Blog not found.' });
        }
        return res.status(200).json({ success: true, blog: rows[0] });
    } catch (error) {
        console.error('Track blog view error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/blogs/:id/like
export const trackBlogLike = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE blogs
             SET likes_count = likes_count + 1
             WHERE id = $1 AND is_published = TRUE
             RETURNING id, likes_count AS "likesCount"`,
            [req.params.id]
        );
        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Blog not found.' });
        }
        return res.status(200).json({ success: true, blog: rows[0] });
    } catch (error) {
        console.error('Track blog like error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/public/visit & POST /api/v1/visits
export const trackSiteVisit = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `INSERT INTO site_analytics (id, total_visits, updated_at)
             VALUES (1, 1, NOW())
             ON CONFLICT (id) DO UPDATE
             SET total_visits = site_analytics.total_visits + 1,
                 updated_at = NOW()
             RETURNING total_visits AS "totalVisits"`
        );
        return res.status(200).json({
            success: true,
            totalVisits: rows[0]?.totalVisits ?? 1,
        });
    } catch (error) {
        console.error('Track site visit error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/public/testimonials & GET /api/v1/testimonials
export const getApprovedTestimonials = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, quote, author_display AS "author", context, rating
             FROM testimonials
             WHERE is_approved = TRUE
             ORDER BY created_at DESC`
        );
        return res.status(200).json({ success: true, testimonials: rows });
    } catch (error) {
        console.error('Get approved testimonials error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/public/bookings
export const createBooking = async (req, res) => {
    try {
        const parsed = bookingSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid booking request.',
            });
        }

        const { name, email, phone, service, language, notes } = parsed.data;

        const serviceRes = await pool.query('SELECT id FROM services WHERE slug = $1', [service]);
        const serviceId = serviceRes.rows[0]?.id || null;

        const { rows } = await pool.query(
            `INSERT INTO appointments (
                client_name, client_email, client_phone, service_id, service_slug, preferred_language, notes
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, client_name AS "clientName", service_slug AS "serviceSlug",
                       preferred_language AS "preferredLanguage", status, created_at AS "createdAt"`,
            [name, email, phone, serviceId, service, language, notes || null]
        );

        return res.status(201).json({
            success: true,
            message: 'Discovery call request received gently.',
            booking: rows[0],
        });
    } catch (error) {
        console.error('Create booking error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/public/feedback
export const submitFeedback = async (req, res) => {
    try {
        const parsed = feedbackSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid reflection input.',
            });
        }

        const { quote, authorDisplay, context, rating, consentToPublish } = parsed.data;

        const { rows } = await pool.query(
            `INSERT INTO testimonials (quote, author_display, context, rating, consent_to_publish, is_approved)
             VALUES ($1, $2, $3, $4, $5, FALSE)
             RETURNING id, created_at AS "createdAt"`,
            [quote, authorDisplay, context, rating, consentToPublish]
        );

        return res.status(201).json({
            success: true,
            message: 'Thank you for sharing your reflection.',
            testimonial: rows[0],
        });
    } catch (error) {
        console.error('Submit feedback error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/public/collaborations
export const createCollaboration = async (req, res) => {
    try {
        const parsed = collaborationSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid collaboration inquiry.',
            });
        }

        const { contactName, organization, email, inquiryType, message } = parsed.data;

        const { rows } = await pool.query(
            `INSERT INTO collaborations (contact_name, organization, email, inquiry_type, message)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, status, created_at AS "createdAt"`,
            [contactName, organization || null, email, inquiryType, message]
        );

        return res.status(201).json({
            success: true,
            message: 'Collaboration inquiry received. Devaki will respond soon.',
            collaboration: rows[0],
        });
    } catch (error) {
        console.error('Create collaboration error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};
