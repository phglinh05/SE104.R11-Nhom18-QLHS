import mysql from 'mysql2/promise'

// Pool kết nối MySQL, cấu hình đọc từ server/.env
// Chỉ lớp repositories được import file này để chạy SQL
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
})

export default pool
