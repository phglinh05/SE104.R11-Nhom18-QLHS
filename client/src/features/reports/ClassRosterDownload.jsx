import { useState } from 'react'
import { Button, message } from 'antd'
import { apiMessage, http } from '../../api/http.js'
import { feId } from '../admin/academics/serverAcademicData.js'
import { createClassRosterDocument } from '../admin/dashboard/adminReportPdf.js'

export default function ClassRosterDownload({ group, students, term, year, server }) {
  const [busy, setBusy] = useState(false)
  const [toast, context] = message.useMessage()

  async function download() {
    setBusy(true)
    try {
      let roster = students
      if (server) {
        const { data } = await http.get('/classes/' + server.classId, { params: { termId: server.termId } })
        roster = data.students.map(row => ({ id: feId('student', row.MaHocSinh), name: row.HoTen }))
      }
      const { pdf } = await createClassRosterDocument({ name: group.name, students: roster, term, year })
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      const name = group.name.replace(/[^\p{L}\p{N}_-]+/gu, '-')
      link.download = ['Danh-sach-lop', name, term && 'HK' + term, year].filter(Boolean).join('_') + '.pdf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      toast.error(error.response ? apiMessage(error) : 'Không thể tải danh sách lớp. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return <>{context}<Button loading={busy} onClick={download}>Tải danh sách lớp (PDF)</Button></>
}
