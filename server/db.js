const mysql = require('mysql2/promise');

// Connection pool reuses MySQL connections cleanly across API requests
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'scaffold_db',
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;
