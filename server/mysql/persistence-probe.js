import { localPool } from './local.js'
import { inTransaction } from '../repositories/transaction.js'

const db = localPool('test', 'migration')
const marker = 'Persist probe phase 12.2'
try {
  const action = process.argv[2]
  if (action === 'create') {
    await inTransaction(db, async cx => {
      const [[{ existing }]] = await cx.execute('SELECT COUNT(*) AS existing FROM LOP WHERE TenLop=?', [marker])
      if (existing) throw new Error('Persistence probe already present. Read and clean the existing probe first.')
      const [[{ MaNamHoc }]] = await cx.query('SELECT MaNamHoc FROM NAMHOC WHERE NamBatDau>=2100 ORDER BY MaNamHoc DESC LIMIT 1')
      const [[{ MaKhoi }]] = await cx.query("SELECT MaKhoi FROM KHOI WHERE TenKhoi='10'")
      const [saved] = await cx.execute('INSERT INTO LOP (MaNamHoc,MaKhoi,TenLop) VALUES (?,?,?)', [MaNamHoc, MaKhoi, marker])
      console.log('Created probe', saved.insertId)
    })
  } else if (action === 'read' || action === 'clean') {
    const id = Number(process.argv[3])
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Expected the inserted probe ID')
    if (action === 'clean') {
      const [result] = await db.execute('DELETE FROM LOP WHERE MaLop=? AND TenLop=?', [id, marker])
      if (result.affectedRows !== 1) throw new Error('Probe not deleted')
      console.log('Removed only the probe', id)
    } else {
      const [[row]] = await db.execute(`SELECT l.MaLop,l.TenLop,n.NamBatDau,k.TenKhoi FROM LOP l
        JOIN NAMHOC n ON n.MaNamHoc=l.MaNamHoc JOIN KHOI k ON k.MaKhoi=l.MaKhoi WHERE l.MaLop=? AND l.TenLop=?`, [id, marker])
      if (!row) throw new Error('Probe not found')
      console.log(JSON.stringify(row))
    }
  } else {
    throw new Error('Expected create, read or clean')
  }
} finally {
  await db.end()
}
