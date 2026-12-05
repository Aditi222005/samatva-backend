import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../src/config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initDatabase = async () => {
    try {
        const schemaPath = path.resolve(__dirname, '../src/db/schema.sql');
        const sql = await fs.readFile(schemaPath, 'utf8');

        console.log('Applying database schema to PostgreSQL...');
        await pool.query(sql);

        const { rows } = await pool.query(
            `SELECT tablename
             FROM pg_tables
             WHERE schemaname = 'public'
             ORDER BY tablename`
        );

        console.log(
            'Database schema applied successfully. Public tables:',
            rows.map((r) => r.tablename).join(', ')
        );
    } catch (error) {
        console.error('Error initializing database:', error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
};

initDatabase();
