// Dùng pool riêng (DB_AUTH_USER) vì user app không có quyền đọc cột PasswordHash.
const columns = 'MaTaiKhoan,VaiTro,MaHocSinh,MaGiaoVien,BiKhoa,PasswordHash'

export function credentialRepository(pool) {
  async function first(sql, values) {
    const [[row]] = await pool.execute(sql, values)
    return row ?? null
  }
  return {
    findByUsername(username) {
      return first(`SELECT ${columns} FROM TAIKHOAN WHERE TenDangNhapChuan=?`, [username.trim().toLowerCase()])
    },
    findById(accountId) {
      return first(`SELECT ${columns} FROM TAIKHOAN WHERE MaTaiKhoan=?`, [accountId])
    },
  }
}
