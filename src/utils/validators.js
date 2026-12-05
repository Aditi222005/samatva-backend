import { z } from 'zod';

// Auth schemas
export const loginSchema = z.object({
    email: z
        .string({ error: 'Email is required.' })
        .trim()
        .email('Invalid email format.')
        .toLowerCase(),
    password: z
        .string({ error: 'Password is required.' })
        .min(8, 'Password must be at least 8 characters.'),
});

export const verifyPinSchema = z.object({
    pin: z
        .string({ error: 'PIN is required.' })
        .regex(/^\d{6}$/, 'Clinical Notes PIN must be exactly 6 digits.'),
});

// Domain schemas for Samatva Psychotherapy endpoints
export const bookingSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
    email: z.string().trim().email('Invalid email format.').toLowerCase(),
    phone: z
        .string()
        .trim()
        .regex(/^[+\d\s-]{8,20}$/, 'Please enter a valid phone or WhatsApp number.'),
    service: z.string().trim().min(1, 'Please select a service offering.'),
    language: z.enum(['English', 'Hindi', 'Marathi'], {
        error: 'Preferred language must be English, Hindi, or Marathi.',
    }),
    notes: z.string().trim().max(2000, 'Notes cannot exceed 2000 characters.').optional().default(''),
});

export const feedbackSchema = z.object({
    quote: z.string().trim().min(10, 'Reflection must be at least 10 characters.').max(1500),
    authorDisplay: z.string().trim().max(80).optional().default('Anonymous'),
    context: z.string().trim().max(120).optional().default('Therapy Client'),
    rating: z.number().int().min(1).max(5).optional().default(5),
    consentToPublish: z.boolean().optional().default(false),
    isApproved: z.boolean().optional().default(true),
});

export const blogSchema = z.object({
    title: z.string().trim().min(3, 'Title is required.').max(200),
    slug: z
        .string()
        .trim()
        .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.'),
    category: z.string().trim().min(2).max(80),
    readTime: z.string().trim().min(2).max(30),
    excerpt: z.string().trim().min(10).max(500),
    highlightPhrase: z.string().trim().max(150).optional().default(''),
    content: z.array(z.string().trim().min(1)).min(1, 'At least one paragraph is required.'),
    isPublished: z.boolean().optional().default(false),
});

export const blogUpdateSchema = z
    .object({
        title: z.string().trim().min(3).max(200).optional(),
        slug: z
            .string()
            .trim()
            .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.')
            .optional(),
        category: z.string().trim().min(2).max(80).optional(),
        readTime: z.string().trim().min(2).max(30).optional(),
        excerpt: z.string().trim().min(10).max(500).optional(),
        highlightPhrase: z.string().trim().max(150).optional(),
        content: z.array(z.string().trim().min(1)).min(1).optional(),
        isPublished: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one field must be provided for update.',
    });

export const collaborationSchema = z.object({
    contactName: z.string().trim().min(2).max(120),
    organization: z.string().trim().max(160).optional().default(''),
    email: z.string().trim().email('Invalid email format.').toLowerCase(),
    inquiryType: z.enum(['workshop', 'ngo', 'campus', 'corporate', 'other']).default('other'),
    message: z.string().trim().min(10, 'Please share a brief description of the collaboration.').max(2500),
});

export const clinicalNoteSchema = z.object({
    appointmentId: z.string().uuid('Invalid appointment ID.').optional().nullable(),
    clientEmail: z.string().trim().email('Invalid client email.').toLowerCase().optional().nullable(),
    clientAlias: z.string().trim().min(1, 'Client alias is required.').max(100),
    sessionDate: z.string().date('Invalid session date (expected YYYY-MM-DD).'),
    summary: z.string().trim().min(1, 'Session summary cannot be empty.').max(10000),
});

export const appointmentUpdateSchema = z
    .object({
        status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
        paymentStatus: z.enum(['Paid', 'Pending']).optional(),
        sessionFee: z.coerce.number().int().min(0).max(100000).optional(),
        paymentReference: z.string().trim().max(120).optional().nullable(),
        sessionDate: z
            .union([z.string().date('Invalid session date (expected YYYY-MM-DD).'), z.literal('')])
            .optional()
            .nullable(),
        sessionTime: z.string().trim().max(40).optional().nullable(),
        scheduledAt: z.string().datetime({ offset: true }).optional().nullable(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one appointment field must be provided.',
    });

export const testimonialUpdateSchema = z.object({
    isApproved: z.boolean(),
});

export const collaborationUpdateSchema = z.object({
    status: z.enum(['new', 'reviewing', 'responded', 'archived']),
});
