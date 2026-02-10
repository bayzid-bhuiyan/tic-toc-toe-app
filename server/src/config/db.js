const mysql = require('mysql2/promise');
require('dotenv').config();

// Create a connection pool
// Pools are better than single connections because they handle
// multiple users simultaneously without crashing.
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10, // Max concurrent connections suitable for shared hosting
    queueLimit: 0
});

// Test the connection on startup
(async () => {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
    }
})();

module.exports = pool;