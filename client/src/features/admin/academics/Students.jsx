import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { Button, Input } from 'antd'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import navigation from '../../../styles/navigation.module.css'
import { AcademicDocument, AcademicLedger, AcademicLink, AcademicToolbar, FieldFeedback, Heading, NoResults, PrintButton, SearchField, SelectField, SemesterOptions } from './academicUi.jsx'
import { currentRules, displayScore, find, gradeLevels, markKey, newId, normalize, semesterResult, subjectAverage, validateStudent } from './academicData.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import shared from './Academics.module.css'
import styles from './Students.module.css'

const personalFields = [['name', 'Họ và tên', 'text', 50], ['birth', 'Ngày sinh', 'date']]
const contactFields = [['email', 'Email', 'email', 50], ['address', 'Địa chỉ', 'text', 100]]
const blank = { name: '', birth: '', email: '', address: '', gender: 'Nữ' }
const dateLabel = value => value.split('-').reverse().join('/')
const compare = (a, b) => a.localeCompare(b, 'vi', { numeric: true })
const pageSize = 8
const views = [['', 'Tất cả học sinh'], ['assigned', 'Đã xếp lớp'], ['unassigned', 'Chưa xếp lớp']]

function Section({ title, children, sectionRef }) {
  return <section className={styles.section} ref={sectionRef}>
    <h2>{title}</h2>
    <div className={styles.sectionContent}>{children}</div>
  </section>
}

function StudentForm({ student, data, save }) {
  const initial = student ?? blank
  const [form, setForm] = useState(initial)
  const [issue, setIssue] = useState(null)
  const navigate = useNavigate()
  const dirty = Object.keys(blank).some(key => form[key] !== initial[key])

  const { afterSave } = useUnsavedChanges(dirty, 'Hồ sơ có thay đổi chưa lưu. Rời biểu mẫu?')

  function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(Object.entries(blank).map(([key]) => [key, form[key].trim()]))
    const problem = validateStudent(values, data.students, student?.id, undefined, currentRules(data))
    if (problem) {
      setIssue(problem)
      event.currentTarget.elements.namedItem(problem.field)?.focus()
      return
    }
    const id = student?.id ?? newId('HS')
    const ok = save(current => {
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
      <Input name={key} type={type} value={form[key]} required maxLength={maxLength}
        status={invalid ? 'error' : undefined} aria-invalid={invalid || undefined}
        aria-describedby={invalid ? 'student-' + key + '-error' : undefined}
        onChange={event => {
          if (invalid) setIssue(null)
          setForm({ ...form, [key]: event.target.value })
        }} />
      <FieldFeedback id={'student-' + key + '-error'} error={invalid ? issue.message : undefined} />
    </label>
  }

  return <div className={styles.studentPage}>
    <Heading title={student ? 'Chỉnh sửa hồ sơ' : 'Tiếp nhận học sinh'}>
      {student && <p>{student.id} · {student.name}</p>}
    </Heading>
    <form className={styles.admission} onSubmit={submit}>
      <Section title="Thông tin cá nhân">
        <div className={styles.fields}>
          {personalFields.map(field)}
          <SelectField label="Giới tính" value={form.gender} onChange={event => setForm({ ...form, gender: event.target.value })}>
            <option>Nữ</option><option>Nam</option>
          </SelectField>
        </div>
      </Section>
      <Section title="Thông tin liên hệ"><div className={styles.fields}>{contactFields.map(field)}</div></Section>
      <div className={styles.formActions}>
        <div className={shared.actions}>
          <Button type="primary" htmlType="submit">Lưu hồ sơ</Button>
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

function ContactDetails({ student }) {
  return <dl className={styles.definition}>
    <div><dt>Email</dt><dd>{student.email}</dd></div>
    <div><dt>Địa chỉ</dt><dd>{student.address}</dd></div>
  </dl>
}

function StudentRecord({ student, data, query }) {
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  const { state } = useLocation()
  const showResults = query.get('view') === 'results'
  const resultsRef = useRef(null)
  const group = find(data.classes, student.classId)
  const result = semesterResult(data, student.id, term)
  useEffect(() => {
    if (showResults) resultsRef.current?.scrollIntoView({ block: 'start' })
  }, [showResults])
  return <div className={styles.studentPage}>
    <header className={styles.dossierHeading}>
      <h1>{student.name}</h1>
      <dl className={styles.identity}>
        <div><dt>Mã học sinh</dt><dd className={styles.numeric}>{student.id}</dd></div>
        <div><dt>Lớp hiện tại</dt><dd>{group?.name ?? 'Chưa xếp lớp'}</dd></div>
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
      <Section title="Thông tin liên hệ"><ContactDetails student={student} /></Section>
      <Section title="Thông tin lớp">
        {group ? <AcademicLink to="classDetail" id={group.id}>Lớp {group.name} · Khối {group.level}</AcademicLink> :
          <div className={shared.actions}><span>Chưa xếp lớp</span><AcademicLink to="classAssign" query={{ studentId: student.id }}>Xếp lớp học sinh</AcademicLink></div>}
      </Section>
      <Section title="Kết quả học tập" sectionRef={resultsRef}>
        <div className={styles.resultsToolbar}>
          <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}>
            <SemesterOptions />
          </SelectField>
          <span className={styles.numeric}>TBHK <strong>{displayScore(result.average)}</strong></span>
        </div>
        <AcademicLedger pagination={false} rowKey="id" dataSource={data.subjects} columns={[
          { title: 'Môn học', dataIndex: 'name' },
          { title: 'TBM', align: 'right', render: (_, subject) => displayScore(subjectAverage(data.marks[markKey(student.id, subject.id, term)])) },
        ]} />
        <div className={styles.reportLink}><AcademicLink to="semesterReport" query={{ semester: term, gradeLevel: group?.level }}>
          Tổng kết học kỳ {term}
        </AcademicLink></div>
      </Section>
    </div>
    <div className={shared.printOnly}>
      <AcademicDocument title="Hồ sơ học sinh" meta={student.id + ' · ' + student.name}>
        <PersonalDetails student={student} />
        <ContactDetails student={student} />
        <p>Lớp hiện tại · {group?.name ?? 'Chưa xếp lớp'}</p>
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
      (!status || (status === 'unassigned' ? !row.classId : Boolean(row.classId)))
  })
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)))
  function changeView(value) {
    setStatus(value)
    setPage(1)
    if (value === 'unassigned') {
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
        scroll={{ x: 680 }} locale={{ emptyText: <NoResults>{data.students.length ? 'Không có hồ sơ phù hợp với bộ lọc' : 'Chưa có hồ sơ học sinh'}</NoResults> }}
        columns={[
          { title: 'STT', width: 54, align: 'right', className: styles.metadata, render: (_, row, i) => (currentPage - 1) * pageSize + i + 1 },
          { title: 'Mã học sinh', width: 120, dataIndex: 'id', className: styles.metadata, sorter: (a, b) => compare(a.id, b.id) },
          { title: 'Họ và tên', className: shared.recordName, sorter: (a, b) => compare(a.name, b.name),
            render: (_, row) => <AcademicLink to="studentDetail" id={row.id}>{row.name}</AcademicLink> },
          { title: 'Giới tính', width: 85, dataIndex: 'gender' },
          { title: 'Ngày sinh', width: 116, className: styles.numeric, sorter: (a, b) => compare(a.birth, b.birth), render: (_, row) => dateLabel(row.birth) },
          { title: 'Lớp', width: 120, sorter: (a, b) => compare(a.classId, b.classId), render: (_, row) => find(data.classes, row.classId)?.name ?? 'Chưa xếp lớp' },
          { title: 'Thao tác', width: 100, align: 'right', render: (_, row) => <AcademicLink to="studentEdit" id={row.id}>Chỉnh sửa</AcademicLink> },
        ]} />
    </section>
  </div>
}

export function Students({ route, data, save, query }) {
  const { id } = useParams()
  if (route === 'studentNew') return <StudentForm data={data} save={save} />
  if (route === 'studentEdit' || route === 'studentDetail') {
    const student = find(data.students, id)
    if (!student) return <NoResults>Không tìm thấy hồ sơ học sinh</NoResults>
    return route === 'studentEdit' ? <StudentForm student={student} data={data} save={save} /> :
      <StudentRecord student={student} data={data} query={query} />
  }
  return <StudentRegister data={data} query={query} />
}
