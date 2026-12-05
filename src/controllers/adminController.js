import pool from '../config/db.js';
import {
    appointmentUpdateSchema,
    blogSchema,
    blogUpdateSchema,
    feedbackSchema,
    testimonialUpdateSchema,
    collaborationUpdateSchema,
    clinicalNoteSchema,
} from '../utils/validators.js';

// GET /api/v1/admin/overview
export const getDashboardOverview = async (req, res) => {
    try {
        const [
            appointmentsRes,
            blogsRes,
            testimonialsRes,
            collaborationsRes,
            notesRes,
            visitsRes,
            recentAppointmentsRes,
        ] = await Promise.all([
            pool.query(
                `SELECT
                    COUNT(*)::int AS total,
                    COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
                    COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
                    COUNT(DISTINCT LOWER(client_email))::int AS unique_clients,
                    COUNT(*) FILTER (WHERE payment_status = 'Paid')::int AS paid_sessions
                 FROM appointments`
            ),
            pool.query(
                `SELECT
                    COUNT(*)::int AS total,
                    COUNT(*) FILTER (WHERE is_published = TRUE)::int AS published,
                    COALESCE(SUM(views_count), 0)::int AS total_views,
                    COALESCE(SUM(likes_count), 0)::int AS total_likes,
                    COALESCE(SUM(comments_count), 0)::int AS total_comments
                 FROM blogs`
            ),
            pool.query(
                `SELECT
                    COUNT(*)::int AS total,
                    COUNT(*) FILTER (WHERE is_approved = FALSE)::int AS pending_approval,
                    COUNT(*) FILTER (WHERE is_approved = TRUE)::int AS approved
                 FROM testimonials`
            ),
            pool.query(
                `SELECT
                    COUNT(*)::int AS total,
                    COUNT(*) FILTER (WHERE status = 'new')::int AS new_inquiries
                 FROM collaborations`
            ),
            pool.query('SELECT COUNT(*)::int AS total FROM clinical_notes WHERE author_id = $1', [
                req.user.id,
            ]),
            pool.query('SELECT total_visits FROM site_analytics WHERE id = 1'),
            pool.query(
                `SELECT id, client_name AS "clientName", client_email AS "clientEmail",
                        service_slug AS "serviceSlug", preferred_language AS "preferredLanguage",
                        status, payment_status AS "paymentStatus",
                        session_date AS "sessionDate", session_time AS "sessionTime",
                        created_at AS "createdAt"
                 FROM appointments
                 ORDER BY created_at DESC
                 LIMIT 6`
            ),
        ]);

        const blogRow = blogsRes.rows[0];
        const apptRow = appointmentsRes.rows[0];

        return res.status(200).json({
            success: true,
            stats: {
                appointments: {
                    total: apptRow.total,
                    pending: apptRow.pending,
                    confirmed: apptRow.confirmed,
                    uniqueClients: apptRow.unique_clients,
                    paidSessions: apptRow.paid_sessions,
                },
                blogs: {
                    total: blogRow.total,
                    published: blogRow.published,
                    totalViews: blogRow.total_views,
                    totalLikes: blogRow.total_likes,
                    totalComments: blogRow.total_comments,
                },
                testimonials: {
                    total: testimonialsRes.rows[0].total,
                    pendingApproval: testimonialsRes.rows[0].pending_approval,
                    approved: testimonialsRes.rows[0].approved,
                },
                collaborations: {
                    total: collaborationsRes.rows[0].total,
                    newInquiries: collaborationsRes.rows[0].new_inquiries,
                },
                clinicalNotes: notesRes.rows[0].total,
                totalVisits: visitsRes.rows[0]?.total_visits ?? 0,
            },
            recentAppointments: recentAppointmentsRes.rows,
        });
    } catch (error) {
        console.error('Dashboard overview error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/admin/appointments
export const getAppointments = async (req, res) => {
    try {
        const { status } = req.query;
        const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
        const hasFilter = typeof status === 'string' && allowed.includes(status);

        const query = `
            SELECT id, client_name AS "clientName", client_email AS "clientEmail",
                   client_phone AS "clientPhone", service_slug AS "serviceSlug",
                   preferred_language AS "preferredLanguage", notes, status,
                   session_fee AS "sessionFee", payment_reference AS "paymentReference",
                   payment_status AS "paymentStatus",
                   TO_CHAR(session_date, 'YYYY-MM-DD') AS "sessionDate",
                   session_time AS "sessionTime",
                   scheduled_at AS "scheduledAt", created_at AS "createdAt"
            FROM appointments
            ${hasFilter ? 'WHERE status = $1' : ''}
            ORDER BY created_at DESC
        `;

        const { rows } = await pool.query(query, hasFilter ? [status] : []);
        return res.status(200).json({ success: true, appointments: rows });
    } catch (error) {
        console.error('Get appointments error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// PATCH /api/v1/admin/appointments/:id
export const updateAppointment = async (req, res) => {
    try {
        const parsed = appointmentUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid appointment update.',
            });
        }

        const {
            status,
            paymentStatus,
            sessionFee,
            paymentReference,
            sessionDate,
            sessionTime,
            scheduledAt,
        } = parsed.data;

        const updates = [];
        const values = [];
        let idx = 1;

        if (status !== undefined) {
            updates.push(`status = $${idx++}`);
            values.push(status);
        }
        if (paymentStatus !== undefined) {
            updates.push(`payment_status = $${idx++}`);
            values.push(paymentStatus);
        }
        if (sessionFee !== undefined) {
            updates.push(`session_fee = $${idx++}`);
            values.push(sessionFee);
        }
        if (paymentReference !== undefined) {
            updates.push(`payment_reference = $${idx++}`);
            values.push(paymentReference || null);
        }
        if (sessionDate !== undefined) {
            updates.push(`session_date = $${idx++}`);
            values.push(sessionDate || null);
        }
        if (sessionTime !== undefined) {
            updates.push(`session_time = $${idx++}`);
            values.push(sessionTime || null);
        }
        if (scheduledAt !== undefined) {
            updates.push(`scheduled_at = $${idx++}`);
            values.push(scheduledAt || null);
        }

        values.push(req.params.id);

        const { rows } = await pool.query(
            `UPDATE appointments
             SET ${updates.join(', ')}
             WHERE id = $${idx}
             RETURNING id, client_name AS "clientName", client_email AS "clientEmail",
                       client_phone AS "clientPhone", service_slug AS "serviceSlug",
                       preferred_language AS "preferredLanguage", notes, status,
                       session_fee AS "sessionFee", payment_reference AS "paymentReference",
                       payment_status AS "paymentStatus",
                       TO_CHAR(session_date, 'YYYY-MM-DD') AS "sessionDate",
                       session_time AS "sessionTime",
                       scheduled_at AS "scheduledAt", created_at AS "createdAt"`,
            values
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Appointment not found.' });
        }

        return res.status(200).json({ success: true, appointment: rows[0] });
    } catch (error) {
        console.error('Update appointment error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/admin/blogs
export const getAdminBlogs = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, slug, title, category, read_time AS "readTime", excerpt,
                    highlight_phrase AS "highlightPhrase", content,
                    is_published AS "isPublished", published_at AS "publishedAt",
                    views_count AS "viewsCount", likes_count AS "likesCount",
                    comments_count AS "commentsCount", created_at AS "createdAt"
             FROM blogs
             ORDER BY created_at DESC`
        );
        return res.status(200).json({ success: true, blogs: rows });
    } catch (error) {
        console.error('Get admin blogs error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/admin/blogs
export const createBlog = async (req, res) => {
    try {
        const parsed = blogSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid blog data.',
            });
        }

        const { title, slug, category, readTime, excerpt, highlightPhrase, content, isPublished } =
            parsed.data;

        const { rows } = await pool.query(
            `INSERT INTO blogs (
                slug, title, category, read_time, excerpt, highlight_phrase,
                content, is_published, published_at, author_id
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)
             RETURNING id, slug, title, category, read_time AS "readTime", excerpt,
                       highlight_phrase AS "highlightPhrase", content,
                       is_published AS "isPublished", published_at AS "publishedAt",
                       views_count AS "viewsCount", likes_count AS "likesCount",
                       comments_count AS "commentsCount", created_at AS "createdAt"`,
            [
                slug,
                title,
                category,
                readTime,
                excerpt,
                highlightPhrase || null,
                JSON.stringify(content),
                isPublished,
                isPublished ? new Date().toISOString() : null,
                req.user.id,
            ]
        );

        return res.status(201).json({ success: true, blog: rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'A journal entry with this slug already exists.',
            });
        }
        console.error('Create blog error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// PATCH /api/v1/admin/blogs/:id (supports inline editing AND publish toggle)
export const updateBlog = async (req, res) => {
    try {
        const parsed = blogUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid blog update payload.',
            });
        }

        const { title, slug, category, readTime, excerpt, highlightPhrase, content, isPublished } =
            parsed.data;

        const updates = [];
        const values = [];
        let idx = 1;

        if (title !== undefined) {
            updates.push(`title = $${idx++}`);
            values.push(title);
        }
        if (slug !== undefined) {
            updates.push(`slug = $${idx++}`);
            values.push(slug);
        }
        if (category !== undefined) {
            updates.push(`category = $${idx++}`);
            values.push(category);
        }
        if (readTime !== undefined) {
            updates.push(`read_time = $${idx++}`);
            values.push(readTime);
        }
        if (excerpt !== undefined) {
            updates.push(`excerpt = $${idx++}`);
            values.push(excerpt);
        }
        if (highlightPhrase !== undefined) {
            updates.push(`highlight_phrase = $${idx++}`);
            values.push(highlightPhrase || null);
        }
        if (content !== undefined) {
            updates.push(`content = $${idx++}::jsonb`);
            values.push(JSON.stringify(content));
        }
        if (isPublished !== undefined) {
            updates.push(`is_published = $${idx}`);
            updates.push(
                `published_at = CASE WHEN $${idx} = TRUE THEN COALESCE(published_at, NOW()) ELSE NULL END`
            );
            values.push(isPublished);
            idx++;
        }

        values.push(req.params.id);

        const { rows } = await pool.query(
            `UPDATE blogs
             SET ${updates.join(', ')}
             WHERE id = $${idx}
             RETURNING id, slug, title, category, read_time AS "readTime", excerpt,
                       highlight_phrase AS "highlightPhrase", content,
                       is_published AS "isPublished", published_at AS "publishedAt",
                       views_count AS "viewsCount", likes_count AS "likesCount",
                       comments_count AS "commentsCount", created_at AS "createdAt"`,
            values
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Blog entry not found.' });
        }

        return res.status(200).json({ success: true, blog: rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'Another journal entry already uses this slug.',
            });
        }
        console.error('Update blog error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// DELETE /api/v1/admin/blogs/:id
export const deleteBlog = async (req, res) => {
    try {
        const { rowCount } = await pool.query('DELETE FROM blogs WHERE id = $1', [req.params.id]);
        if (rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Blog entry not found.' });
        }
        return res.status(200).json({ success: true, message: 'Journal entry deleted.' });
    } catch (error) {
        console.error('Delete blog error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/admin/testimonials
export const getAdminTestimonials = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, quote, author_display AS "authorDisplay", context, rating,
                    consent_to_publish AS "consentToPublish", is_approved AS "isApproved",
                    created_at AS "createdAt"
             FROM testimonials
             ORDER BY is_approved ASC, created_at DESC`
        );
        return res.status(200).json({ success: true, testimonials: rows });
    } catch (error) {
        console.error('Get admin testimonials error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/admin/testimonials (Manual feedback posting by therapist)
export const createAdminTestimonial = async (req, res) => {
    try {
        const parsed = feedbackSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid reflection data.',
            });
        }

        const { quote, authorDisplay, context, rating, consentToPublish, isApproved } = parsed.data;

        const { rows } = await pool.query(
            `INSERT INTO testimonials (quote, author_display, context, rating, consent_to_publish, is_approved)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, quote, author_display AS "authorDisplay", context, rating,
                       consent_to_publish AS "consentToPublish", is_approved AS "isApproved",
                       created_at AS "createdAt"`,
            [quote, authorDisplay, context, rating, consentToPublish ?? true, isApproved ?? true]
        );

        return res.status(201).json({ success: true, testimonial: rows[0] });
    } catch (error) {
        console.error('Create admin testimonial error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// PATCH /api/v1/admin/testimonials/:id
export const updateTestimonialApproval = async (req, res) => {
    try {
        const parsed = testimonialUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid approval payload.',
            });
        }

        const { rows } = await pool.query(
            `UPDATE testimonials
             SET is_approved = $1
             WHERE id = $2
             RETURNING id, quote, author_display AS "authorDisplay", context, rating,
                       consent_to_publish AS "consentToPublish", is_approved AS "isApproved",
                       created_at AS "createdAt"`,
            [parsed.data.isApproved, req.params.id]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Reflection not found.' });
        }

        return res.status(200).json({ success: true, testimonial: rows[0] });
    } catch (error) {
        console.error('Update testimonial error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// DELETE /api/v1/admin/testimonials/:id
export const deleteTestimonial = async (req, res) => {
    try {
        const { rowCount } = await pool.query('DELETE FROM testimonials WHERE id = $1', [
            req.params.id,
        ]);
        if (rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Reflection not found.' });
        }
        return res.status(200).json({ success: true, message: 'Reflection deleted.' });
    } catch (error) {
        console.error('Delete testimonial error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/admin/collaborations
export const getCollaborations = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, contact_name AS "contactName", organization, email,
                    inquiry_type AS "inquiryType", message, status, created_at AS "createdAt"
             FROM collaborations
             ORDER BY created_at DESC`
        );
        return res.status(200).json({ success: true, collaborations: rows });
    } catch (error) {
        console.error('Get collaborations error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// PATCH /api/v1/admin/collaborations/:id
export const updateCollaborationStatus = async (req, res) => {
    try {
        const parsed = collaborationUpdateSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid status update.',
            });
        }

        const { rows } = await pool.query(
            `UPDATE collaborations
             SET status = $1
             WHERE id = $2
             RETURNING id, contact_name AS "contactName", organization, email,
                       inquiry_type AS "inquiryType", message, status, created_at AS "createdAt"`,
            [parsed.data.status, req.params.id]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Collaboration inquiry not found.' });
        }

        return res.status(200).json({ success: true, collaboration: rows[0] });
    } catch (error) {
        console.error('Update collaboration error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// GET /api/v1/admin/clinical-notes (Protected by requireAdmin + requireNotesVault)
export const getClinicalNotes = async (req, res) => {
    try {
        const clientEmail = typeof req.query.clientEmail === 'string' ? req.query.clientEmail.trim() : null;

        const { rows } = await pool.query(
            `SELECT id, appointment_id AS "appointmentId", client_email AS "clientEmail",
                    client_alias AS "clientAlias",
                    TO_CHAR(session_date, 'YYYY-MM-DD') AS "sessionDate",
                    summary, created_at AS "createdAt", updated_at AS "updatedAt"
             FROM clinical_notes
             WHERE author_id = $1
               AND ($2::text IS NULL OR LOWER(client_email) = LOWER($2) OR LOWER(client_alias) LIKE '%' || LOWER($2) || '%')
             ORDER BY session_date DESC, created_at DESC`,
            [req.user.id, clientEmail || null]
        );
        return res.status(200).json({ success: true, notes: rows });
    } catch (error) {
        console.error('Get clinical notes error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/admin/clinical-notes (Protected by requireAdmin + requireNotesVault)
export const createClinicalNote = async (req, res) => {
    try {
        const parsed = clinicalNoteSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid clinical note.',
            });
        }

        const { appointmentId, clientEmail, clientAlias, sessionDate, summary } = parsed.data;
        const { rows } = await pool.query(
            `INSERT INTO clinical_notes (appointment_id, author_id, client_email, client_alias, session_date, summary)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, appointment_id AS "appointmentId", client_email AS "clientEmail",
                       client_alias AS "clientAlias",
                       TO_CHAR(session_date, 'YYYY-MM-DD') AS "sessionDate",
                       summary, created_at AS "createdAt", updated_at AS "updatedAt"`,
            [appointmentId || null, req.user.id, clientEmail || null, clientAlias, sessionDate, summary]
        );

        return res.status(201).json({ success: true, note: rows[0] });
    } catch (error) {
        console.error('Create clinical note error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// DELETE /api/v1/admin/clinical-notes/:id (Protected by requireAdmin + requireNotesVault)
export const deleteClinicalNote = async (req, res) => {
    try {
        const { rowCount } = await pool.query(
            'DELETE FROM clinical_notes WHERE id = $1 AND author_id = $2',
            [req.params.id, req.user.id]
        );
        if (rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Clinical note not found.' });
        }
        return res.status(200).json({ success: true, message: 'Clinical note deleted.' });
    } catch (error) {
        console.error('Delete clinical note error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};
