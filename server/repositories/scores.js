import { requireTransaction } from './transaction.js'

// DAL cho loại điểm (số cột, hệ số) và điểm thành phần của học sinh.

export function scoreDecimal(value) {
  if (value === null || (typeof value === 'string' && /^(?:[0-9](?:\.\d{1,2})?|10(?:\.0{1,2})?)$/u.test(value))) return value
  throw new RangeError('Grade must be NULL or decimal text in 0–10 with up to two places')
}

// Gom các điểm thành phần của một dòng CTBANGDIEMMON (bí danh `alias`) thành một cột, dạng '15PHUT:1=8.00,15PHUT:2=7.50'.
export const scoreCells = alias => `(SELECT GROUP_CONCAT(c.MaLoaiDiem,':',c.Lan,'=',c.Diem) FROM DIEMTHANHPHAN c
  WHERE c.MaBangDiem=${alias}.MaBangDiem AND c.MaHocSinh=${alias}.MaHocSinh) AS Diem`

// '15PHUT:2=7.50' -> { '15PHUT': [null, '7.50'] }
function parseCells(text) {
  const scores = {}
  for (const cell of text?.split(',') ?? []) {
    const [, code, number, value] = /^(.+):(\d+)=(.+)$/u.exec(cell)
    const list = scores[code] ??= []
    while (list.length < number) list.push(null)
    list[number - 1] = value
  }
  return scores
}

export const withScores = rows => rows.map(row => ({ ...row, Diem: parseCells(row.Diem) }))

// Học kỳ đã chốt dùng số cột và hệ số lưu lúc chốt, học kỳ chưa chốt dùng quy định hiện hành.
export async function termScoreTypes(db, termId) {
  const [rows] = await db.execute(`SELECT l.MaLoaiDiem,l.TenLoaiDiem,COALESCE(k.SoCot,l.SoCot) AS SoCot,COALESCE(k.HeSo,l.HeSo) AS HeSo
    FROM LOAIDIEM l LEFT JOIN LOAIDIEMHOCKY k ON k.MaLoaiDiem=l.MaLoaiDiem AND k.MaHocKy=? ORDER BY l.ThuTu`, [termId])
  return rows
}

export function scoreTypeRepository(db) {
  async function exists(sql, values) {
    const [rows] = await db.execute(sql + ' LIMIT 1', values)
    return rows.length > 0
  }
  return {
    async current() {
      const [rows] = await db.execute('SELECT MaLoaiDiem,TenLoaiDiem,SoCot,HeSo FROM LOAIDIEM ORDER BY ThuTu')
      return rows
    },
    async update({ code, columns, weight }) {
      requireTransaction(db)
      await db.execute('UPDATE LOAIDIEM SET SoCot=?,HeSo=? WHERE MaLoaiDiem=?', [columns, weight, code])
    },
    // Có điểm nằm ở cột vượt quá `columns` trong các học kỳ theo quy định hiện hành không.
    usedBeyond(code, columns) {
      return exists(`SELECT 1 FROM DIEMTHANHPHAN c JOIN BANGDIEM b ON b.MaBangDiem=c.MaBangDiem
        WHERE c.MaLoaiDiem=? AND c.Lan>? AND NOT EXISTS (SELECT 1 FROM LOAIDIEMHOCKY k WHERE k.MaHocKy=b.MaHocKy)`, [code, columns])
    },
    hasScoreOutside(min, max) {
      return exists(`SELECT 1 FROM DIEMTHANHPHAN c JOIN BANGDIEM b ON b.MaBangDiem=c.MaBangDiem
        JOIN HOCKY k ON k.MaHocKy=b.MaHocKy WHERE k.DaChot=0 AND (c.Diem<? OR c.Diem>?)`, [min, max])
    },
    // Giữ lại số cột và hệ số khi chốt học kỳ. Học kỳ mở lại rồi chốt tiếp vẫn theo bản đã giữ.
    async keepForTerm(termId) {
      requireTransaction(db)
      await db.execute(`INSERT INTO LOAIDIEMHOCKY (MaHocKy,MaLoaiDiem,SoCot,HeSo)
        SELECT ?,l.MaLoaiDiem,l.SoCot,l.HeSo FROM LOAIDIEM l
        WHERE NOT EXISTS (SELECT 1 FROM LOAIDIEMHOCKY k WHERE k.MaHocKy=?)`, [termId, termId])
    },
  }
}
