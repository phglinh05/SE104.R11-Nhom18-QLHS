import { stillStudying } from './academic.js'
import { scoreCells, withScores } from './scores.js'

// DAL cho các màn Giáo viên: chỉ đọc dữ liệu của những lớp được truyền vào (BUS xác định phạm vi phụ trách).
export function teacherPortalRepository(db) {
  async function inClasses(classIds, sql, values = []) {
    if (!classIds.length) return []
    const [rows] = await db.execute(sql.replace('(:classes)', '(' + classIds.map(() => '?').join(',') + ')'), [...values, ...classIds])
    return rows
  }

  return {
    classes(classIds) {
      return inClasses(classIds, `SELECT l.MaLop,l.TenLop,l.HoatDong,k.TenKhoi,p.MaGiaoVien AS MaGVCN,g.HoTen AS TenGVCN
        FROM LOP l JOIN KHOI k USING (MaKhoi) LEFT JOIN PHANCONGCHUNHIEM p ON p.MaLop=l.MaLop
        LEFT JOIN GIAOVIEN g ON g.MaGiaoVien=p.MaGiaoVien
        WHERE l.MaLop IN (:classes) ORDER BY k.TenKhoi,l.TenLop`)
    },
    roster(termId, classIds) {
      return inClasses(classIds, `SELECT e.MaLop,h.MaHocSinh,h.HoTen FROM XEPLOP e JOIN HOCSINH h USING (MaHocSinh)
        JOIN HOCKY k ON k.MaHocKy=e.MaHocKy WHERE ${stillStudying} AND e.MaHocKy=? AND e.MaLop IN (:classes) ORDER BY e.MaLop,h.MaHocSinh`, [termId])
    },
    teaching(termId, classIds) {
      return inClasses(classIds, `SELECT p.MaLop,p.MaMonHoc,p.MaGiaoVien,g.HoTen FROM PHANCONGGIANGDAY p
        JOIN GIAOVIEN g USING (MaGiaoVien) WHERE p.MaHocKy=? AND p.MaLop IN (:classes) ORDER BY p.MaLop,p.MaMonHoc`, [termId])
    },
    gradebooks(termId, classIds) {
      return inClasses(classIds, `SELECT MaBangDiem,MaLop,MaMonHoc,PhienBan FROM BANGDIEM
        WHERE MaHocKy=? AND MaLop IN (:classes)`, [termId])
    },
    async grades(termId, classIds) {
      return withScores(await inClasses(classIds, `SELECT b.MaLop,b.MaMonHoc,d.MaHocSinh,${scoreCells('d')}
        FROM CTBANGDIEMMON d JOIN BANGDIEM b USING (MaBangDiem) JOIN HOCSINH h ON h.MaHocSinh=d.MaHocSinh
        JOIN HOCKY k ON k.MaHocKy=b.MaHocKy WHERE ${stillStudying} AND b.MaHocKy=? AND b.MaLop IN (:classes)`, [termId]))
    },
  }
}
