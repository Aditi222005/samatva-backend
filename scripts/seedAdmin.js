import bcrypt from 'bcryptjs';
import pool from '../src/config/db.js';

const seedDevakiAdmin = async () => {
    try {
        const fullName = 'Devaki';
        const email = 'devaki@samatvapsychotherapy.com'; // Replace with Devaki's actual email
        const rawPassword = 'Samatva@2026'; // Replace before running
        const rawNotesPin = '482910'; // 6-digit PIN for clinical session summaries

        const passwordHash = await bcrypt.hash(rawPassword, 12);
        const pinHash = await bcrypt.hash(rawNotesPin, 12);

        const query = `
      INSERT INTO users (full_name, email, password_hash, notes_pin_hash, role)
      VALUES ($1, $2, $3, $4, 'admin')
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        password_hash = EXCLUDED.password_hash,
        notes_pin_hash = EXCLUDED.notes_pin_hash,
        failed_login_attempts = 0,
        locked_until = NULL
      RETURNING id, email, role;
    `;

        const { rows } = await pool.query(query, [fullName, email, passwordHash, pinHash]);
        console.log('Admin seeded successfully:', rows[0] || 'Admin already exists');
    } catch (err) {
        console.error('Error seeding admin:', err);
    } finally {
        await pool.end();
    }
};

seedDevakiAdmin();