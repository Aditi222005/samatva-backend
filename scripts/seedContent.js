import pool from '../src/config/db.js';

const services = [
    {
        slug: 'young-adults-counseling',
        title: 'One-to-One Counseling for Young Adults',
        shortTitle: 'Young Adults Counseling',
        audience: 'Ages 18–30 • 50-minute online sessions',
        description:
            'Navigate career uncertainty, identity shifts, burnout, boundaries, and relationship patterns with clarity and self-compassion.',
        highlights: ['Anxiety & overthinking', 'Life transitions & purpose', 'Boundaries & self-worth'],
        imageUrl: '/images/service-young-adults.jpg',
        accentColor: '#EBC48E',
        displayOrder: 1,
    },
    {
        slug: 'women-counseling',
        title: 'One-to-One Counseling for Women',
        shortTitle: 'Counseling for Women',
        audience: 'Individual therapy • Safe, affirming space',
        description:
            'Unpack invisible emotional labour, people-pleasing, life roles, grief, and inner expectations to reclaim your voice and balance.',
        highlights: ['Emotional exhaustion', 'Identity & caregiving load', 'Trauma-informed healing'],
        imageUrl: '/images/service-women.jpg',
        accentColor: '#DAA268',
        displayOrder: 2,
    },
    {
        slug: 'saath-support-group',
        title: 'Saath — Support Group for Parents of Neurodivergent Children',
        shortTitle: 'Saath Support Group',
        audience: 'Facilitated peer community • Small cohorts',
        description:
            'A warm, stigma-free circle where parents feel heard, share lived wisdom, and care for their own emotional well-being alongside their child’s journey.',
        highlights: ['Shared lived experiences', 'Caregiver burnout relief', 'Guided reflection'],
        imageUrl: '/images/service-saath.jpg',
        accentColor: '#C9D1B0',
        displayOrder: 3,
    },
    {
        slug: 'workshops-and-trainings',
        title: 'Workshops & Trainings',
        shortTitle: 'Workshops & Trainings',
        audience: 'Colleges, NGOs & Organizations',
        description:
            'Interactive, experiential sessions on emotional regulation, burnout prevention, trauma sensitivity, and psychologically safe teams.',
        highlights: ['Campus mental health', 'Workplace well-being', 'Custom group modules'],
        imageUrl: '/images/service-workshops.jpg',
        accentColor: '#D6DBC6',
        displayOrder: 4,
    },
];

const blogs = [
    {
        slug: 'why-everything-irritates-you-after-work',
        title: 'Why everything irritates you after work',
        category: 'Emotional Regulation',
        readTime: '4 min read',
        excerpt:
            'That sudden snap at a small question at 7 PM is rarely about the dishes — it is often an overfilled emotional cup asking for decompression.',
        highlightPhrase: 'overfilled emotional cup',
        content: [
            'Many high-functioning adults spend eight hours holding composure, absorbing unspoken tension, and making micro-decisions — only to feel inexplicably irritable the moment they reach safety at home.',
            'Irritability is frequently a secondary signal: beneath it live sensory fatigue, unmet boundaries, and the quiet grief of having no unscheduled breath.',
            'Instead of judging yourself for snapping, try a 10-minute transition ritual between roles — water, silence, or gentle movement — before stepping into evening conversations.',
        ],
    },
    {
        slug: 'when-i-am-fine-isnt-really-fine',
        title: "When 'I am fine' isn't really fine",
        category: 'Self-Awareness',
        readTime: '5 min read',
        excerpt:
            'How emotional armor keeps us moving through busy days, and what happens when we gently allow someone to ask us a second time.',
        highlightPhrase: 'emotional armor',
        content: [
            '"I am fine" is often the quickest doorway out of vulnerability when we worry our honest answer might burden others or unravel our composure.',
            'In Gestalt work, we notice how holding everything together in the body creates quiet tension in the jaw, shoulders, and breath.',
            'Therapy offers a space where you do not have to shrink your struggle into a polite two-word summary.',
        ],
    },
    {
        slug: 'the-hidden-emotions-behind-anger',
        title: 'The hidden emotions behind anger',
        category: 'Inner Child & REBT',
        readTime: '6 min read',
        excerpt:
            'Anger is often a protective bodyguard standing in front of hurt, helplessness, or fear of not being heard. Learning to listen changes everything.',
        highlightPhrase: 'protective bodyguard',
        content: [
            'Most of us were taught to view anger as an unwelcome flaw. Yet clinically, anger frequently carries vital information about a crossed boundary or an unmet need.',
            'When we slow down enough to look behind the heat of anger, we often discover softer truths: disappointment, exhaustion, or longing for respect.',
            'Approaching anger with curiosity rather than shame opens the door to healthier expression and deeper self-trust.',
        ],
    },
];

const testimonials = [
    {
        quote:
            'For the first time, I did not feel rushed to "fix" myself. Devaki listens with such steadiness that I slowly learned to hear my own voice without guilt.',
        authorDisplay: 'A.M., 26',
        context: 'Young Adult Counseling • 8 months in therapy',
        rating: 5,
        consentToPublish: true,
        isApproved: true,
    },
    {
        quote:
            'Being able to switch naturally between Marathi and English made all the difference. Certain family memories simply could not be translated — and here, they did not have to be.',
        authorDisplay: 'S.K., 34',
        context: 'One-to-One Counseling for Women',
        rating: 5,
        consentToPublish: true,
        isApproved: true,
    },
    {
        quote:
            'Saath gave us a room where nobody offered unsolicited advice or pity. Just parents breathing together, laughing, crying, and feeling less alone.',
        authorDisplay: 'R. & P., Parents',
        context: 'Saath Support Group Cohort',
        rating: 5,
        consentToPublish: true,
        isApproved: true,
    },
    {
        quote:
            'The grounding exercises we practiced after my second session helped me get through a very overwhelming week at work without spiraling.',
        authorDisplay: 'M.V., 24',
        context: 'Young Adult Counseling',
        rating: 5,
        consentToPublish: true,
        isApproved: false,
    },
];

const seedContent = async () => {
    try {
        const adminRes = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
        const adminId = adminRes.rows[0]?.id || null;

        for (const s of services) {
            await pool.query(
                `INSERT INTO services (slug, title, short_title, audience, description, highlights, image_url, accent_color, display_order)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 ON CONFLICT (slug) DO NOTHING`,
                [
                    s.slug,
                    s.title,
                    s.shortTitle,
                    s.audience,
                    s.description,
                    s.highlights,
                    s.imageUrl,
                    s.accentColor,
                    s.displayOrder,
                ]
            );
        }

        for (const b of blogs) {
            await pool.query(
                `INSERT INTO blogs (slug, title, category, read_time, excerpt, highlight_phrase, content, is_published, published_at, author_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, TRUE, NOW(), $8)
                 ON CONFLICT (slug) DO NOTHING`,
                [
                    b.slug,
                    b.title,
                    b.category,
                    b.readTime,
                    b.excerpt,
                    b.highlightPhrase,
                    JSON.stringify(b.content),
                    adminId,
                ]
            );
        }

        const existingTestimonials = await pool.query('SELECT COUNT(*)::int AS count FROM testimonials');
        if (existingTestimonials.rows[0].count === 0) {
            for (const t of testimonials) {
                await pool.query(
                    `INSERT INTO testimonials (quote, author_display, context, rating, consent_to_publish, is_approved)
                     VALUES ($1, $2, $3, $4, $5, $6)`,
                    [t.quote, t.authorDisplay, t.context, t.rating, t.consentToPublish, t.isApproved]
                );
            }
        }

        const existingAppointments = await pool.query('SELECT COUNT(*)::int AS count FROM appointments');
        if (existingAppointments.rows[0].count === 0) {
            const firstService = await pool.query(
                "SELECT id FROM services WHERE slug = 'young-adults-counseling' LIMIT 1"
            );
            await pool.query(
                `INSERT INTO appointments (client_name, client_email, client_phone, service_id, service_slug, preferred_language, notes, status)
                 VALUES
                 ('Ananya Deshmukh', 'ananya.d@example.com', '+91 98201 44120', $1, 'young-adults-counseling', 'Marathi', 'Looking for support around work burnout and family boundaries.', 'pending'),
                 ('Rhea Kapoor', 'rhea.k@example.com', '+91 98195 77210', $1, 'women-counseling', 'English', 'Would like a 15-minute discovery call next Tuesday evening.', 'confirmed')`,
                [firstService.rows[0]?.id || null]
            );
        }

        const existingCollabs = await pool.query('SELECT COUNT(*)::int AS count FROM collaborations');
        if (existingCollabs.rows[0].count === 0) {
            await pool.query(
                `INSERT INTO collaborations (contact_name, organization, email, inquiry_type, message, status)
                 VALUES
                 ('Prof. Meera Joshi', 'St. Xavier Counseling Cell', 'meera.joshi@college.edu', 'campus', 'Interested in hosting a 90-minute emotional regulation workshop for final-year psychology & arts students.', 'new')`
            );
        }

        if (adminId) {
            const existingNotes = await pool.query('SELECT COUNT(*)::int AS count FROM clinical_notes');
            if (existingNotes.rows[0].count === 0) {
                await pool.query(
                    `INSERT INTO clinical_notes (author_id, client_alias, session_date, summary)
                     VALUES
                     ($1, 'Client A.M. (Session #14)', CURRENT_DATE - INTERVAL '2 days', 'Explored post-work irritability through Gestalt body-awareness check-in. Client identified jaw tension as an early boundary cue and agreed to practice a 10-minute transition walk before dinner.')`,
                    [adminId]
                );
            }
        }

        console.log('Initial Samatva content seeded successfully.');
    } catch (error) {
        console.error('Error seeding content:', error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
};

seedContent();
