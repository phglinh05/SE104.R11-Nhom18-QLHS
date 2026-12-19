import { appendAudit } from './audit.js'
import { conflict, requireTransaction } from './transaction.js'

const tables = {
  subject: ['BAOCAOTKMON', 'CTBAOCAOTKMON', 'MaBaoCaoTKMon'],
  semester: ['BAOCAOTKHOCKY', 'CTBAOCAOTKHOCKY', 'MaBaoCaoTKHocKy'],
}
function reportTables(type) {
  if (!Object.hasOwn(tables, type)) throw new TypeError('Invalid report type')
  return tables[type]
}

export function reportRepository(db) {
  return {
    async databaseName() {
      const [[row]] = await db.query('SELECT DATABASE() AS name')
      return row.name
    },
    async context(type, reportId) {
      const [table, , id] = reportTables(type)
      const subject = type === 'subject' ? ',MaMonHoc' : ''
      const [[row]] = await db.execute(`SELECT MaHocKy${subject} FROM ${table} WHERE ${id}=?`, [reportId])
      return row ?? null
    },
    async request(type, actorId, key) {
      const [table, , id] = reportTables(type)
      const [[row]] = await db.execute(`SELECT ${id} AS id,DauVanTay FROM ${table} WHERE NguoiLap=? AND KhoaYeuCau=?`,
        [actorId, key])
      return row ?? null
    },
    async listSnapshots(type, { termId, subjectId, classIds, limit = 25, offset = 0 }) {
      const [table, detail, id] = reportTables(type)
      if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0 ||
          (classIds !== undefined && (!Array.isArray(classIds) || classIds.length > 200)) ||
          (type === 'semester' && subjectId !== undefined)) throw new TypeError('Invalid report query')
      if (classIds?.length === 0) return []
      const args = [termId]
      let filter = ''
      if (subjectId !== undefined) {
        filter += ' AND r.MaMonHoc=?'
        args.push(subjectId)
      }
      if (classIds) {
        filter += ` AND EXISTS (SELECT 1 FROM ${detail} d WHERE d.${id}=r.${id} AND d.MaLop IN (${classIds.map(() => '?').join(',')}))`
        args.push(...classIds)
      }
      const [rows] = await db.execute(`SELECT r.${id} AS id,r.MaHocKy,r.ThoiDiemLap,r.NhanNamHoc,r.NhanHocKy
        FROM ${table} r WHERE r.MaHocKy=?${filter} ORDER BY r.ThoiDiemLap DESC,r.${id} DESC LIMIT ? OFFSET ?`,
      [...args, limit, offset])
      return rows
    },
    // Invoke on the same transaction as preview validation and audit insertion.
    async insertSnapshot(type, header, rows) {
      requireTransaction(db)
      const [table, detail, id] = reportTables(type)
      if (!Buffer.isBuffer(header.fingerprint) || header.fingerprint.length !== 32 ||
        !/^[A-Za-z0-9_-]{1,64}$/u.test(header.key ?? '') || !rows.length) throw new TypeError('Invalid snapshot metadata')
      const isSubject = type === 'subject'
      const columns = 'MaNamHoc,MaHocKy,NguoiLap,NhanNamHoc,NhanHocKy,NhanKhoiLoc,DiemDatMon,DiemDatHocKy,PhienBanTinh,KhoaYeuCau,DauVanTay'
      const values = [header.yearId, header.termId, header.actorId, header.yearLabel, header.termLabel,
        header.levelLabel, header.subjectPass, header.semesterPass, header.formulaVersion,
        header.key, header.fingerprint]
      const specific = isSubject ? 'MaMonHoc,TenMonSnapshot' : 'DanhMucMonSnapshot'
      values.push(...(isSubject ? [header.subjectId, header.subjectName] : [JSON.stringify(header.subjects)]))
      let reportId
      try {
        const [result] = await db.execute(`INSERT INTO ${table} (${columns},${specific}) VALUES (${values.map(() => '?').join(',')})`, values)
        reportId = result.insertId
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY') throw error
        const [[row]] = await db.execute(`SELECT ${id} AS id,DauVanTay FROM ${table} WHERE NguoiLap=? AND KhoaYeuCau=? FOR SHARE`,
          [header.actorId, header.key])
        if (!row?.DauVanTay.equals(header.fingerprint)) throw conflict('Snapshot key already represents a different request')
        return { id: row.id, created: false }
      }
      for (const row of rows) {
        await db.execute(`INSERT INTO ${detail} (${id},MaLop,MaNamHoc,TenLopSnapshot,NhanKhoiSnapshot,SiSo,SoLuongDat,SoLuongThieu,TiLe)
          VALUES (?,?,?,?,?,?,?,?,?)`, [reportId, row.classId, header.yearId, row.className, row.level,
          row.size, row.passed, row.missing, row.passRate])
      }
      await appendAudit(db, { actorId: header.actorId, correlationId: header.correlationId, action: 'snapshot', resource: 'report',
        resourceId: (isSubject ? '1:' : '2:') + reportId, after: { reportId } })
      return { id: reportId, created: true }
    },
    async readSnapshot(type, reportId, classIds) {
      const [table, detail, id] = reportTables(type)
      if (classIds !== undefined && (!Array.isArray(classIds) || classIds.length > 200)) throw new TypeError('Invalid report scope')
      if (classIds?.length === 0) return null
      const filter = classIds ? ' AND MaLop IN (' + classIds.map(() => '?').join(',') + ')' : ''
      const [rows] = await db.execute(`SELECT MaLop,TenLopSnapshot,NhanKhoiSnapshot,SiSo,SoLuongDat,SoLuongThieu,TiLe
        FROM ${detail} WHERE ${id}=?${filter} ORDER BY MaLop`, [reportId, ...(classIds ?? [])])
      if (classIds && !rows.length) return null
      const specific = type === 'subject' ? 'MaMonHoc,TenMonSnapshot' : 'DanhMucMonSnapshot'
      const [[header]] = await db.execute(`SELECT ${id} AS id,MaNamHoc,MaHocKy,${specific},ThoiDiemLap,NhanNamHoc,NhanHocKy,
        NhanKhoiLoc,DiemDatMon,DiemDatHocKy,PhienBanTinh FROM ${table} WHERE ${id}=?`, [reportId])
      // A scoped viewer must not infer school-wide subject metadata from other classes.
      if (header && classIds && type === 'semester') delete header.DanhMucMonSnapshot
      return header ? { header, rows } : null
    },
  }
}
