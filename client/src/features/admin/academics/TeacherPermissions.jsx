import { useState } from 'react'
import { Alert, Button, Checkbox, Popconfirm, Select, message } from 'antd'
import { apiMessage, http } from '../../../api/http.js'
import { AcademicLedger, AcademicLink, AcademicToolbar, SelectField } from './academicUi.jsx'
import { find, isClosedTerm, slotKey } from './academicData.js'
import { permissionNotes, permissionTypes } from './permissionData.js'
import { serverIdOf } from './serverAcademicData.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './Academics.module.css'

function PermissionForm({ teacher, data, dto, term, onSubmit, onClose }) {
  const [type, setType] = useState('editGrades')
  const [classId, setClassId] = useState('')
  const [subjectIds, setSubjectIds] = useState([])
  const [busy, setBusy] = useState(false)
  const { confirmLeave } = useUnsavedChanges(Boolean(classId), 'Quyền đang chọn chưa được lưu. Rời biểu mẫu?')
  const bySubject = type !== 'viewClass'
  const subjects = data.subjects.filter(row => row.active && (!row.countedTerms || row.countedTerms.includes(term)))
  const taught = subject => data.assignments[slotKey(classId, subject.id, term)] === teacher.id

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    const saved = await onSubmit({ type, classId: serverIdOf('class', classId, dto.classes),
      termId: dto.terms.find(row => String(row.number) === term)?.id,
      subjectIds: bySubject ? subjectIds.map(id => serverIdOf('subject', id, dto.subjects)) : undefined })
    if (!saved) setBusy(false)
  }

  return <form className={styles.paperForm} aria-label="Cấp quyền bổ sung" onSubmit={submit}>
    <div className={styles.fields}>
      <div className={styles.field}>
        <span>Loại quyền</span>
        <Select aria-label="Loại quyền" value={type} onChange={setType}
          options={Object.entries(permissionTypes).map(([value, label]) => ({ value, label }))} />
      </div>
      <SelectField label="Lớp" value={classId} onChange={event => { setClassId(event.target.value); setSubjectIds([]) }}>
        <option value="">Chọn lớp</option>
        {data.classes.filter(row => row.active !== false).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </SelectField>
    </div>
    <p className={styles.muted}>{permissionNotes[type]} Áp dụng cho học kỳ {term}.</p>
    {bySubject && classId && <Checkbox.Group aria-label="Môn học" value={subjectIds} onChange={setSubjectIds}
      options={subjects.map(row => ({ value: row.id, label: row.name + (taught(row) ? ' (đang dạy)' : ''), disabled: taught(row) }))} />}
    <div className={styles.actions}>
      <Button type="primary" htmlType="submit" loading={busy} disabled={!classId || (bySubject && !subjectIds.length)}>Cấp quyền</Button>
      <Button onClick={() => confirmLeave(onClose)}>Hủy</Button>
    </div>
  </form>
}

// Quyền Admin cấp thêm cho một giáo viên, ngoài phân công giảng dạy và chủ nhiệm. Chỉ có khi dùng dữ liệu máy chủ.
export function TeacherPermissions({ teacher, data, dto, reload, term }) {
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [toast, toastContext] = message.useMessage()
  const rows = data.permissions.filter(row => row.teacherId === teacher.id && row.term === term)

  async function send(request, done) {
    setError('')
    let saved = true
    try {
      await request()
      toast.success(done)
    } catch (problem) {
      setError(apiMessage(problem))
      saved = false
    }
    await reload()
    return saved
  }

  async function grant(body) {
    const url = '/teachers/' + serverIdOf('teacher', teacher.id, dto.teachers) + '/permissions'
    const saved = await send(() => http.post(url, body), 'Đã cấp quyền.')
    if (saved) setAdding(false)
    return saved
  }

  return <section className={styles.dataSurface} aria-label="Quyền bổ sung">
    {toastContext}
    <AcademicToolbar actions={!adding && !isClosedTerm(data, term) && teacher.active !== false && <Button type="primary" onClick={() => setAdding(true)}>Cấp quyền</Button>}>
      <h2>Quyền bổ sung · Học kỳ {term}</h2>
    </AcademicToolbar>
    {error && <Alert type="error" showIcon closable title={error} onClose={() => setError('')} />}
    {adding && <PermissionForm key={term} teacher={teacher} data={data} dto={dto} term={term} onSubmit={grant} onClose={() => setAdding(false)} />}
    <AcademicLedger rowKey="id" pagination={false} scroll={{ x: 480 }} dataSource={rows}
      emptyText="Chưa cấp quyền nào ngoài phân công" columns={[
        { title: 'Lớp', render: (_, row) => <AcademicLink to="classDetail" id={row.classId}>{find(data.classes, row.classId)?.name ?? row.classId}</AcademicLink> },
        { title: 'Môn', render: (_, row) => row.subjectId ? find(data.subjects, row.subjectId)?.name ?? row.subjectId : 'Tất cả môn' },
        { title: 'Quyền', render: (_, row) => permissionTypes[row.type] },
        { title: 'Thao tác', render: (_, row) => <Popconfirm title="Thu hồi quyền này?" okText="Thu hồi" cancelText="Hủy"
          description="Giáo viên mất quyền ngay. Điểm đã nhập được giữ nguyên."
          onConfirm={() => send(() => http.delete('/teacher-permissions/' + row.id), 'Đã thu hồi quyền.')}>
          <Button type="link" danger>Thu hồi</Button></Popconfirm> },
      ]} />
  </section>
}
