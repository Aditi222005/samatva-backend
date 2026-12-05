import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { loginSchema, verifyPinSchema } from '../utils/validators.js';

const isProduction = process.env.NODE_ENV === 'production';

const BASE_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
};

const ADMIN_COOKIE_OPTIONS = {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 8 * 60 * 60 * 1000, // 8-hour workday session
};

const NOTES_COOKIE_OPTIONS = {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 15 * 60 * 1000, // 15-minute vault unlock
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

// POST /api/v1/auth/admin/login
export const adminLogin = async (req, res) => {
    try {
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid login input.',
            });
        }

        const { email, password } = parsed.data;

        const { rows } = await pool.query(
            `SELECT id, full_name, email, password_hash, role, failed_login_attempts, locked_until
             FROM users
             WHERE email = $1 AND role = $2`,
            [email, 'admin']
        );

        const admin = rows[0];

        if (!admin || !admin.password_hash) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        const now = new Date();
        if (admin.locked_until && new Date(admin.locked_until) > now) {
            return res.status(423).json({
                success: false,
                message: 'Account temporarily locked due to multiple failed attempts. Try again later.',
            });
        }

        const isPasswordValid = await bcrypt.compare(password, admin.password_hash);

        if (!isPasswordValid) {
            // Reset counter if a previous lockout has already expired before counting this failure
            const lockExpired = admin.locked_until && new Date(admin.locked_until) <= now;
            const previousAttempts = lockExpired ? 0 : admin.failed_login_attempts;
            const attempts = previousAttempts + 1;
            const lockTime = attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_DURATION_MS) : null;

            await pool.query(
                'UPDATE users SET failed_login_attempts = $1, locked_until = $2 WHERE id = $3',
                [attempts, lockTime, admin.id]
            );

            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        await pool.query(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = NOW() WHERE id = $1',
            [admin.id]
        );

        const token = jwt.sign(
            { id: admin.id, email: admin.email, role: admin.role },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.cookie('samatva_admin_token', token, ADMIN_COOKIE_OPTIONS);

        return res.status(200).json({
            success: true,
            message: `Welcome back, ${admin.full_name}.`,
            admin: {
                id: admin.id,
                fullName: admin.full_name,
                email: admin.email,
                role: admin.role,
            },
        });
    } catch (error) {
        console.error('Admin login error:', error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error.',
        });
    }
};

// GET /api/v1/auth/admin/session (silent check for UI hydration without 401 console noise)
export const getAdminSession = async (req, res) => {
    try {
        const token = req.cookies?.samatva_admin_token;
        if (!token) {
            return res.status(200).json({ success: true, authenticated: false, admin: null });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== 'admin') {
            return res.status(200).json({ success: true, authenticated: false, admin: null });
        }

        const { rows } = await pool.query(
            `SELECT id, full_name AS "fullName", email, role, last_login_at AS "lastLoginAt"
             FROM users
             WHERE id = $1 AND role = $2`,
            [decoded.id, 'admin']
        );

        if (!rows[0]) {
            return res.status(200).json({ success: true, authenticated: false, admin: null });
        }

        return res.status(200).json({
            success: true,
            authenticated: true,
            admin: rows[0],
        });
    } catch {
        return res.status(200).json({ success: true, authenticated: false, admin: null });
    }
};

// GET /api/v1/auth/admin/me
export const getAdminProfile = async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, full_name AS "fullName", email, role, last_login_at AS "lastLoginAt"
             FROM users
             WHERE id = $1 AND role = $2`,
            [req.user.id, 'admin']
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, message: 'Admin not found.' });
        }

        return res.status(200).json({
            success: true,
            admin: rows[0],
        });
    } catch (error) {
        console.error('Get admin profile error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/auth/admin/verify-notes-pin
export const verifyNotesPin = async (req, res) => {
    try {
        const parsed = verifyPinSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                success: false,
                message: parsed.error.issues[0]?.message || 'Invalid PIN format.',
            });
        }

        const { rows } = await pool.query(
            'SELECT notes_pin_hash FROM users WHERE id = $1 AND role = $2',
            [req.user.id, 'admin']
        );

        const admin = rows[0];
        if (!admin || !admin.notes_pin_hash) {
            return res.status(400).json({
                success: false,
                message: 'Clinical Notes PIN is not configured.',
            });
        }

        const isPinValid = await bcrypt.compare(parsed.data.pin, admin.notes_pin_hash);
        if (!isPinValid) {
            return res.status(401).json({
                success: false,
                message: 'Incorrect Clinical Notes PIN.',
            });
        }

        const notesToken = jwt.sign(
            { id: req.user.id, scope: 'clinical_notes' },
            process.env.NOTES_TOKEN_SECRET,
            { expiresIn: '15m' }
        );

        res.cookie('samatva_notes_vault', notesToken, NOTES_COOKIE_OPTIONS);

        return res.status(200).json({
            success: true,
            message: 'Session notes vault unlocked for 15 minutes.',
        });
    } catch (error) {
        console.error('Verify PIN error:', error);
        return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// POST /api/v1/auth/admin/logout
export const adminLogout = (req, res) => {
    res.clearCookie('samatva_admin_token', BASE_COOKIE_OPTIONS);
    res.clearCookie('samatva_notes_vault', BASE_COOKIE_OPTIONS);
    return res.status(200).json({
        success: true,
        message: 'Signed out securely.',
    });
};
