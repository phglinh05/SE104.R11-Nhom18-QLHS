import mysql from 'mysql2/promise'
import { readFileSync } from 'node:fs'

// Pool kết nối MySQL, cấu hình đọc từ server/.env
// Chỉ lớp repositories được import file này để chạy SQL
function boundedInteger(value, fallback, max) {
  const parsed = Number(value ?? fallback)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) throw new Error('Invalid numeric database configuration')
  return parsed
}

export function createDatabasePool(env = process.env) {
  return mysql.createPool({
    host: env.DB_HOST || '127.0.0.1',
    port: boundedInteger(env.DB_PORT, 3306, 65535),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: boundedInteger(env.DB_POOL_SIZE, 10, 50),
    queueLimit: 50,
    connectTimeout: boundedInteger(env.DB_CONNECT_TIMEOUT_MS, 3000, 30000),
    dateStrings: true,
    decimalNumbers: false,
    timezone: 'Z',
    ssl: env.DB_SSL_CA_FILE ? { ca: readFileSync(env.DB_SSL_CA_FILE), rejectUnauthorized: true, verifyIdentity: true } : undefined,
  })
}

export default createDatabasePool()
