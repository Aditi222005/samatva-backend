import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
    console.error('FATAL ERROR: DATABASE_URL is not defined in .env');
    process.exit(1);
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false, // Required for Supabase cloud PostgreSQL connections
    },
    max: 10, // Maximum active connections in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 10000, // Fail fast if Supabase doesn't respond in 10s
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err);
    process.exit(-1);
});

export default pool;