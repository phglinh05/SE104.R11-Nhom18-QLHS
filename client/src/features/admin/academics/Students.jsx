import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { Alert, Button, Input, Modal, Popconfirm } from 'antd'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { apiMessage, http } from '../../../api/http.js'
import { devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import navigation from '../../../styles/navigation.module.css'
import { AcademicDocument, AcademicLedger, AcademicLink, AcademicToolbar, FieldFeedback, Heading, NoResults, PrintButton, SearchField, SelectField, SemesterOptions } from './academicUi.jsx'
import { classIn, countedIn, currentRules, displayScore, find, gradeLevels, hasFinished, hasMarks, leaveReasons, markKey, newId, normalize, scoreTypesOf, semesterResult, setStudentLeave, subjectAverage, transferStudent, validateStudent } from './academicData.js'
import { feId } from './serverAcademicData.js'
import { AdmissionCredentials, AdmissionYear, StudentAdmissionImport } from './StudentAdmission.jsx'
import { admitStudent } from './studentAdmissionData.js'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import shared from './Academics.module.css'
import styles from './Students.module.css'

const personalFields = [['name', 'Họ và tên', 'text', 50], ['birth', 'Ngày sinh', 'date']]
const contactFields = [['email', 'Email (cá nhân)', 'email', 254], ['address', 'Địa chỉ', 'text', 100]]
const blank = { name: '', birth: '', email: '', address: '', gender: 'Nữ' }
const dateLabel = value => value.split('-').reverse().join('/')
const compare = (a, b) => a.localeCompare(b, 'vi', { numeric: true })
const pageSize = 8
const views = [['', 'Tất cả học sinh'], ['assigned', 'Đã xếp lớp'], ['unassigned', 'Chưa xếp lớp'], ['graduated', 'Tốt nghiệp'], ['left', 'Đã nghỉ']]
const noteLabels = { 'Nghỉ học': 'Ghi chú', 'Chuyển trường': 'Trường chuyển đến', 'Buộc thôi học': 'Số quyết định, lý do' }
// Chữ hiện ở cột Lớp khi học sinh không học lớp nào trong năm đang xem
const outsideClass = student => student.left?.reason ?? (student.graduated ? 'Đã tốt nghiệp' : hasFinished(student) ? 'Hoàn thành lớp 12' : 'Chưa xếp lớp')

function Section({ title, children, sectionRef }) {
  return <section className={styles.section} ref={sectionRef}>
    <h2>{title}</h2>
    <div className={styles.sectionContent}>{children}</div>
  </section>
}

function StudentForm({ student, data, save, dto, reload }) {
  const initial = student ?? blank
  const [form, setForm] = useState(initial)
  const [issue, setIssue] = useState(null)
  const [admissionYear, setAdmissionYear] = useState(dto?.year.startYear)
  const [importOpen, setImportOpen] = useState(false)
  const [admitted, setAdmitted] = useState(null)
  const [admitting, setAdmitting] = useState(false)
  const [admissionError, setAdmissionError] = useState('')
  const liveAdmission = Boolean(dto && !student)
  const navigate = useNavigate()
  const [submitSave, saving] = useSaving(save)
  const dirty = !admitted && Object.keys(blank).some(key => form[key] !== initial[key])

  const { afterSave } = useUnsavedChanges(dirty, 'Hồ sơ có thay đổi chưa lưu. Rời biểu mẫu?')

  async function submit(event) {
    event.preventDefault()
    if (admitting || admitted) return
    const values = Object.fromEntries(Object.entries(blank).map(([key]) => [key, form[key].trim()]))
    const problem = validateStudent(values, data.students, student?.id, undefined, currentRules(data))
    if (problem) {
      setIssue(problem)
      event.currentTarget.elements.namedItem(problem.field)?.focus()
      return
    }
    if (liveAdmission) {
      setAdmitting(true)
      setAdmissionError('')
      try {
        setAdmitted(await admitStudent(values, admissionYear))
        await reload()
      } catch (error) {
        setAdmissionError(apiMessage(error))
      } finally {
        setAdmitting(false)
      }
      return
    }
    const id = student?.id ?? newId('HS')
    const ok = await submitSave(current => {
      const latestProblem = validateStudent(values, current.students, student?.id, undefined, currentRules(current))
      if (latestProblem) throw new Error(latestProblem.message)
      return { ...current, students: student
        ? current.students.map(row => row.id === id ? { ...row, ...values } : row)
        : [...current.students, { ...values, id, classId: '' }] }
    })
    if (ok) afterSave(() => navigate(devWorkspacePath('ADMIN', 'studentDetail', { params: { id } }), {
      replace: true,
      state: { saved: student ? 'edit' : 'admission' },
    }))
  }

  function field([key, label, type, maxLength]) {
    const invalid = issue?.field === key
    return <label className={shared.field} key={key}>{label}
      <Input name={key} type={type} value={form[key]} required={key !== 'email'} maxLength={maxLength}
        status={invalid ? 'error' : undefined} aria-invalid={invalid || undefined}
        aria-describedby={invalid ? 'student-' + key + '-error' : undefined}
        onChange={event => {
          if (invalid) setIssue(null)
          setForm({ ...form, [key]: event.target.value })
        }} />
      <FieldFeedback id={'student-' + key + '-error'} error={invalid ? issue.message : undefined} />
    </label>
  }

  function viewAdmitted() {
    afterSave(() => navigate(devWorkspacePath('ADMIN', 'studentDetail', {
      params: { id: feId('student', admitted.MaHocSinh) },
    }), { replace: true, state: { saved: 'admission' } }))
  }

  return <div className={styles.studentPage}>
    <Heading title={student ? 'Chỉnh sửa hồ sơ' : 'Tiếp nhận học sinh'}
      actions={liveAdmission && <Button type="primary" onClick={() => setImportOpen(true)}
        disabled={dirty || admitting}>Nhập từ Excel</Button>}>
      {student && <p>{student.id} · {student.name}</p>}
    </Heading>
    {importOpen && <StudentAdmissionImport data={data} dto={dto} reload={reload} onClose={() => setImportOpen(false)} />}
    {admitted && <Modal open title="Đã tiếp nhận học sinh" cancelButtonProps={{ hidden: true }}
      onCancel={viewAdmitted} okText="Xem hồ sơ" onOk={viewAdmitted}>
      <p>{admitted.HoTen}</p>
      <AdmissionCredentials rows={[admitted]} />
    </Modal>}
    {admissionError && <Alert type="error" showIcon title={admissionError} />}
    <form className={styles.admission} onSubmit={submit}>
      <Section title="Thông tin cá nhân">
        <div className={styles.fields}>
          {personalFields.map(field)}
          {liveAdmission && <AdmissionYear years={dto.years} value={admissionYear} onChange={setAdmissionYear} disabled={admitting} />}
          <SelectField label="Giới tính" value={form.gender} onChange={event => setForm({ ...form, gender: event.target.value })}>
            <option>Nữ</option><option>Nam</option>
          </SelectField>
        </div>
      </Section>
      <Section title="Thông tin liên hệ"><div className={styles.fields}>
        {contactFields.map(entry => field(liveAdmission && entry[0] === 'email'
          ? ['email', 'Email (cá nhân, không bắt buộc)', 'email', 254] : entry))}
      </div></Section>
      <div className={styles.formActions}>
        <div className={shared.actions}>
          <Button type="primary" htmlType="submit" loading={saving || admitting} disabled={Boolean(admitted)}>Lưu hồ sơ</Button>
          <AcademicLink to={student ? 'studentDetail' : 'students'} id={student?.id}>Hủy</AcademicLink>
        </div>
        {dirty && <span className={styles.metadata} role="status">Có thay đổi chưa lưu</span>}
      </div>
    </form>
  </div>
}

function PersonalDetails({ student }) {
  return <dl className={styles.definition}>
    <div><dt>Họ và tên</dt><dd>{student.name}</dd></div>
    <div><dt>Ngày sinh</dt><dd className={styles.numeric}>{dateLabel(student.birth)}</dd></div>
    <div><dt>Giới tính</dt><dd>{student.gender}</dd></div>
  </dl>
}

function ContactDetails({ student, account }) {
  return <dl className={styles.definition}>
    <div><dt>Email (cá nhân)</dt><dd>{student.email || '—'}</dd></div>
    <div><dt>Email tài khoản</dt><dd>{account?.email || 'Chưa cấp tài khoản'}</dd></div>
    <div><dt>Địa chỉ</dt><dd>{student.address}</dd></div>
  </dl>
}

// Chuyển lớp trong năm học: các học kỳ chưa kết thúc và điểm của các kỳ đó sang lớp mới.
function TransferClass({ student, group, data, save }) {
  const [target, setTarget] = useState('')
  const [message, setMessage] = useState('')
  const limit = currentRules(data).capacity
  const graded = hasMarks(data, student.id)
  const options = data.classes.filter(row => row.id !== group.id && (row.level === group.level || !graded))
    .map(row => ({ ...row, size: data.students.filter(item => item.classId === row.id).length }))
  const name = find(data.classes, target)?.name
  return <div className={shared.actions}>
    <SelectField aria-label="Lớp chuyển đến" value={target} onChange={event => { setTarget(event.target.value); setMessage('') }}>
      <option value="">Chọn lớp chuyển đến</option>
      {options.map(row => <option key={row.id} value={row.id} disabled={row.size >= limit}>{row.name} ({row.size}/{limit})</option>)}
    </SelectField>
    <Popconfirm title={'Chuyển ' + student.name + ' sang lớp ' + name + '?'} okText="Chuyển lớp" cancelText="Hủy"
      description="Áp dụng cho các học kỳ chưa kết thúc. Điểm đã nhập đi theo học sinh sang lớp mới."
      onConfirm={async () => { if (await save(current => transferStudent(current, student.id, target), setMessage)) setTarget('') }}>
      <Button disabled={!target}>Chuyển lớp</Button>
    </Popconfirm>
    {message && <span role="alert">{message}</span>}
  </div>
}

// Nghỉ học / chuyển trường / buộc thôi học: giữ hồ sơ và điểm, học kỳ đang học dở không xét kết quả, tài khoản bị khóa.
function LeaveStatus({ student, data, save }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState(leaveReasons[0])
  const [day, setDay] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const apply = async leave => { if (await save(current => setStudentLeave(current, student.id, leave), setMessage)) { setOpen(false); setMessage('') } }
  if (student.left) {
    const className = find(data.classes, student.left.classId)?.name
    return <div className={shared.actions}>
      <span>{student.left.reason} từ ngày {dateLabel(student.left.date)}{student.left.note && ' · ' + noteLabels[student.left.reason] + ': ' + student.left.note}{className && ' · Lớp trước khi nghỉ: ' + className}</span>
      <Popconfirm title={student.name + ' đi học lại?'} okText="Đi học lại" cancelText="Hủy"
        description="Học sinh trở về lớp trước khi nghỉ. Tài khoản cần mở khóa lại ở trang Tài khoản." onConfirm={() => apply(null)}>
        <Button>Đi học lại</Button>
      </Popconfirm>
    </div>
  }
  if (!open) return <div className={shared.actions}><span>Đang học</span><Button danger onClick={() => setOpen(true)}>Cho nghỉ / chuyển trường</Button></div>
  return <div className={shared.actions}>
    <SelectField label="Lý do" value={reason} onChange={event => setReason(event.target.value)}>{leaveReasons.map(item => <option key={item}>{item}</option>)}</SelectField>
    <label className={shared.field}>Ngày nghỉ<Input type="date" value={day} onChange={event => setDay(event.target.value)} /></label>
    <label className={shared.field}>{noteLabels[reason]}<Input value={note} maxLength={200} onChange={event => setNote(event.target.value)} /></label>
    <Popconfirm title={'Xác nhận ' + student.name + ' ' + reason.toLowerCase() + '?'} okText="Xác nhận" cancelText="Hủy"
      description="Học kỳ đang học không xét kết quả và không tính vào sĩ số lớp. Hồ sơ, điểm và báo cáo đã lưu được giữ. Tài khoản bị khóa."
      onConfirm={() => apply({ date: day, reason, note: note.trim() })}><Button danger type="primary">Lưu</Button></Popconfirm>
    <Button onClick={() => { setOpen(false); setMessage('') }}>Hủy</Button>
    {message && <span role="alert">{message}</span>}
  </div>
}

// Đã xác nhận tốt nghiệp ở trang Xét lên lớp; hủy được khi ghi nhầm.
function GraduationStatus({ student, dto, reload }) {
  const [message, setMessage] = useState('')
  async function undo() {
    try {
      const server = dto.students.find(row => feId('student', row.id) === student.id)
      await http.delete('/students/' + server.id + '/graduation', { params: { version: server.version } })
      setMessage('')
    } catch (problem) {
      setMessage(apiMessage(problem))
    }
    await reload()
  }
  return <div className={shared.actions}>
    <span>Đã tốt nghiệp, xác nhận ngày {dateLabel(student.graduated)}</span>
    <Popconfirm title={'Hủy xác nhận tốt nghiệp của ' + student.name + '?'} okText="Hủy xác nhận" cancelText="Đóng"
      description="Chỉ dùng khi ghi nhầm. Tài khoản cần mở khóa lại ở trang Tài khoản." onConfirm={undo}><Button>Hủy xác nhận</Button></Popconfirm>
    {message && <span role="alert">{message}</span>}
  </div>
}

function StudentRecord({ student, data, save, query, dto, reload }) {
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  const { state } = useLocation()
  const showResults = query.get('view') === 'results'
  const resultsRef = useRef(null)
  const group = find(data.classes, student.classId)
  const result = semesterResult(data, student.id, term)
  const account = data.accounts?.find(row => row.role === 'STUDENT' && row.profileId === student.id)
  const classLabel = group ? `${group.name} · Khối ${group.level}` : outsideClass(student)
  const studyStatus = student.left?.reason ?? (student.graduated ? 'Đã tốt nghiệp' : hasFinished(student) ? 'Hoàn thành lớp 12' : 'Đang học')
  const averageLabel = student.left && !classIn(student, term) ? student.left.reason : displayScore(result.average)
  const subjects = data.subjects.filter(subject => countedIn(subject, term) || data.marks[markKey(student.id, subject.id, term)])
    .map(subject => ({ ...subject, average: subjectAverage(data.marks[markKey(student.id, subject.id, term)], scoreTypesOf(data, term)) }))
  const termLabel = term === '2' ? 'Học kỳ II' : 'Học kỳ I'
  const yearLabel = dto?.year && `${dto.year.startYear}–${Number(dto.year.startYear) + 1}`
  useEffect(() => {
    if (showResults) resultsRef.current?.scrollIntoView({ block: 'start' })
  }, [showResults])
  return <div className={styles.studentPage}>
    <header className={styles.dossierHeading}>
      <h1>{student.name}</h1>
      <dl className={styles.identity}>
        <div><dt>Mã học sinh</dt><dd className={styles.numeric}>{student.id}</dd></div>
        <div><dt>Lớp hiện tại</dt><dd>{group?.name ?? outsideClass(student)}</dd></div>
        {student.repeats > 0 && <div><dt>Ở lại lớp</dt><dd>{student.repeats} lần</dd></div>}
      </dl>
      <div className={shared.actions}>
        <AcademicLink primary to="studentEdit" id={student.id}>Chỉnh sửa</AcademicLink>
        <PrintButton>In / Lưu PDF</PrintButton>
      </div>
    </header>
    {state?.saved && <div className={styles.saved} role="status">
      <strong>Đã lưu hồ sơ.</strong>
      <AcademicLink to="students">Về hồ sơ học sinh</AcademicLink>
      {state.saved === 'admission' && <AcademicLink to="studentNew">Tiếp nhận học sinh khác</AcademicLink>}
    </div>}
    <div className={styles.dossier}>
      <Section title="Thông tin cá nhân"><PersonalDetails student={student} /></Section>
      <Section title="Thông tin liên hệ"><ContactDetails student={student} account={account} /></Section>
      <Section title="Thông tin lớp">
        <div className={styles.classDetails}>{group ? <><AcademicLink to="classDetail" id={group.id}>Lớp {group.name} · Khối {group.level}</AcademicLink>
          {!student.graduated && <TransferClass student={student} group={group} data={data} save={save} />}</> :
          !student.left && !hasFinished(student) && <div className={shared.actions}><span>Chưa xếp lớp</span><AcademicLink to="classAssign" query={{ studentId: student.id }}>Xếp lớp học sinh</AcademicLink></div>}
        {student.graduated ? <GraduationStatus student={student} dto={dto} reload={reload} /> : <LeaveStatus student={student} data={data} save={save} />}</div>
      </Section>
      <Section title="Kết quả học tập" sectionRef={resultsRef}>
        <div className={styles.resultsToolbar}>
          <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}>
            <SemesterOptions />
          </SelectField>
          <span className={styles.numeric}>TBHK <strong>{averageLabel}</strong></span>
        </div>
        <AcademicLedger pagination={false} rowKey="id" dataSource={subjects} columns={[
          { title: 'Môn học', dataIndex: 'name' },
          { title: 'TBM', align: 'right', render: (_, subject) => displayScore(subject.average) },
        ]} />
        <div className={styles.reportLink}><AcademicLink to="semesterReport" query={{ semester: term, gradeLevel: group?.level }}>
          Tổng kết học kỳ {term}
        </AcademicLink></div>
      </Section>
    </div>
    <div className={shared.printOnly}>
      <AcademicDocument title="Hồ sơ học sinh" meta={[student.id, student.name, yearLabel].filter(Boolean).join(' · ')}>
        <section><h3>Thông tin cá nhân</h3><PersonalDetails student={student} /></section>
        <section><h3>Thông tin liên hệ</h3><ContactDetails student={student} account={account} /></section>
        <section>
          <h3>Thông tin lớp</h3>
          <dl className={styles.definition}>
            <div><dt>Lớp hiện tại</dt><dd>{classLabel}</dd></div>
            <div><dt>Trạng thái</dt><dd>{studyStatus}</dd></div>
            {student.repeats > 0 && <div><dt>Ở lại lớp</dt><dd>{student.repeats} lần</dd></div>}
          </dl>
        </section>
        <section>
          <h3>Kết quả học tập · {termLabel}</h3>
          <p>Trung bình học kỳ <strong>{averageLabel}</strong></p>
          {subjects.length ? <table className={styles.printResults}>
            <thead><tr><th scope="col">Môn học</th><th scope="col">TBM</th></tr></thead>
            <tbody>{subjects.map(subject => <tr key={subject.id}><td>{subject.name}</td><td>{displayScore(subject.average)}</td></tr>)}</tbody>
          </table> : <p>Không có môn học trong học kỳ này.</p>}
        </section>
      </AcademicDocument>
    </div>
  </div>
}

function StudentRegister({ data, query }) {
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [level, setLevel] = useState(query.get('gradeLevel') ?? '')
  const [classId, setClassId] = useState(query.get('classId') ?? '')
  const [status, setStatus] = useState(query.get('classStatus') ?? '')
  const [page, setPage] = useState(1)
  const availableClasses = data.classes.filter(group => !level || group.level === level)
  const needle = normalize(deferredSearch)
  const rows = data.students.filter(row => {
    const group = find(data.classes, row.classId)
    return normalize([row.name, row.id, group?.name, row.classId].join(' ')).includes(needle) &&
      (!level || group?.level === level) && (!classId || row.classId === classId) &&
      (!status || (status === 'left' ? row.left : status === 'graduated' ? row.graduated : status === 'unassigned' ? !row.classId && !row.left && !hasFinished(row) : row.classId))
  })
  const average = term => (_, row) => classIn(row, term) ? displayScore(semesterResult(data, row.id, term).average, 'Chưa đủ điểm') : row.left?.reason ?? '—'
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)))
  function changeView(value) {
    setStatus(value)
    setPage(1)
    if (['unassigned', 'graduated', 'left'].includes(value)) {
      setLevel('')
      setClassId('')
    }
  }

  return <div className={styles.studentPage}>
    <Heading title="Hồ sơ học sinh" actions={<>
      {status === 'unassigned' && <AcademicLink to="classAssign">Xếp lớp học sinh</AcademicLink>}
      <AcademicLink primary to="studentNew">Tiếp nhận học sinh</AcademicLink>
    </>} />
    <section className={styles.register} aria-label="Sổ học sinh">
      <div className={styles.views} role="group" aria-label="Trạng thái xếp lớp">
        {views.map(([value, label]) => <button key={value} className={navigation.item} type="button"
          aria-pressed={status === value} onClick={() => changeView(value)}>{label}</button>)}
      </div>
      <AcademicToolbar actions={<span className={styles.metadata} aria-live="polite">{rows.length} hồ sơ</span>}>
        <SearchField label="Tìm học sinh" placeholder="Tên, mã hoặc lớp"
          value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} allowClear />
        <SelectField label="Khối" value={level} disabled={status === 'unassigned'}
          onChange={event => { setLevel(event.target.value); setClassId(''); setPage(1) }}>
          <option value="">Tất cả khối</option>{gradeLevels.map(item => <option key={item}>{item}</option>)}
        </SelectField>
        <SelectField label="Lớp" value={classId} disabled={status === 'unassigned'}
          onChange={event => { setClassId(event.target.value); setPage(1) }}>
          <option value="">Tất cả lớp</option>{availableClasses.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={rows} loading={search !== deferredSearch}
        pagination={{ pageSize, current: currentPage, onChange: setPage, hideOnSinglePage: true, showSizeChanger: false }}
        scroll={{ x: 900 }} locale={{ emptyText: <NoResults>{data.students.length ? 'Không có hồ sơ phù hợp với bộ lọc' : 'Chưa có hồ sơ học sinh'}</NoResults> }}
        columns={[
          { title: 'STT', width: 54, align: 'right', className: styles.metadata, render: (_, row, i) => (currentPage - 1) * pageSize + i + 1 },
          { title: 'Mã học sinh', width: 120, dataIndex: 'id', className: styles.metadata, sorter: (a, b) => compare(a.id, b.id) },
          { title: 'Họ và tên', className: shared.recordName, sorter: (a, b) => compare(a.name, b.name),
            render: (_, row) => <AcademicLink to="studentDetail" id={row.id}>{row.name}</AcademicLink> },
          { title: 'Giới tính', width: 85, dataIndex: 'gender' },
          { title: 'Ngày sinh', width: 116, className: styles.numeric, sorter: (a, b) => compare(a.birth, b.birth), render: (_, row) => dateLabel(row.birth) },
          { title: 'Lớp', width: 120, sorter: (a, b) => compare(a.classId, b.classId), render: (_, row) => find(data.classes, row.classId)?.name ?? outsideClass(row) },
          { title: 'TB học kỳ I', width: 110, align: 'right', render: average('1') },
          { title: 'TB học kỳ II', width: 110, align: 'right', render: average('2') },
          { title: 'Thao tác', width: 100, align: 'right', render: (_, row) => <AcademicLink to="studentEdit" id={row.id}>Chỉnh sửa</AcademicLink> },
        ]} />
    </section>
  </div>
}

export function Students({ route, data, save, query, dto, reload }) {
  const { id } = useParams()
  if (route === 'studentNew') return <StudentForm data={data} save={save} dto={dto} reload={reload} />
  if (route === 'studentEdit' || route === 'studentDetail') {
    const student = find(data.students, id)
    if (!student) return <NoResults>Không tìm thấy hồ sơ học sinh</NoResults>
    return route === 'studentEdit' ? <StudentForm student={student} data={data} save={save} /> :
      <StudentRecord student={student} data={data} save={save} query={query} dto={dto} reload={reload} />
  }
  return <StudentRegister data={data} query={query} />
}
