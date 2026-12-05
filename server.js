import 'dotenv/config';
import app from './src/app.js';
import pool from './src/config/db.js';

const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET', 'NOTES_TOKEN_SECRET'];

const validateEnv = () => {
    const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
    if (missing.length > 0) {
        console.error(`FATAL ERROR: Missing required environment variables: ${missing.join(', ')}`);
        process.exit(1);
    }
};

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
    validateEnv();

    try {
        await pool.query('SELECT 1');
        console.log('PostgreSQL connection verified.');
    } catch (error) {
        console.warn('Warning: Could not verify PostgreSQL connection on startup:', error.message);
    }

    const server = app.listen(PORT, () => {
        console.log(`Samatva backend server running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
    });

    const shutdown = async (signal) => {
        console.log(`\n${signal} received. Closing HTTP server and database pool...`);
        server.close(async () => {
            await pool.end();
            console.log('Shutdown complete.');
            process.exit(0);
        });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
