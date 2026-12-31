import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button } from 'antd'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import { EmptyState, ErrorState } from '../../components/common'
import { devWorkspacePath } from '../../routes/workspaceRoutes.js'
import { accountsOf } from '../admin/academics/accountData.js'
import { AcademicLedger, AcademicToolbar, Heading, SearchField, SelectField, SemesterField } from '../admin/academics/academicUi.jsx'
import { currentRules, displayScore, find, markKey, normalize, reaches, reportDraft, semesterResult, slotKey, subjectAverage } from '../admin/academics/academicData.js'
import { feId, serverIdOf } from '../admin/academics/serverAcademicData.js'
import { permissionTypes } from '../admin/academics/permissionData.js'
import { GradeGrid } from '../admin/academics/Gradebook.jsx'
import { useUnsavedChanges } from '../admin/academics/useUnsavedChanges.js'
import styles from '../admin/academics/Academics.module.css'
import dashboardStyles from '../admin/dashboard/AdminDashboard.module.css'
import recordStyles from '../admin/academics/Students.module.css'
import navigationStyles from '../../styles/navigation.module.css'
import { createReportDocument } from '../admin/dashboard/adminReportPdf.js'
import ReportPreviewModal from '../reports/ReportPreviewModal.jsx'
import ClassRosterDownload from '../reports/ClassRosterDownload.jsx'
import { reportColumns, reportTableRows } from '../reports/reportPresentation.js'
import { useApiToken } from '../../api/useApiToken.js'
import { toTeacherData, useServerTeacher } from './serverTeacherData.js'
import { saveTeacherGrades, teacherReportRows, teacherScope } from './teacherData.js'

const stateLabels = { empty: 'Chưa nhập', partial: 'Chưa đủ điểm', complete: 'Đã đủ điểm' }
const pagination = { pageSize: 10, hideOnSinglePage: true }

function TeacherLink({ to, query, className, children }) {
  return <Link className={className ?? navigationStyles.item} to={devWorkspacePath('TEACHER', to, { query })}>{children}</Link>
}

function RecordSection({ title, children }) {
  return <section className={recordStyles.section}><h2>{title}</h2><div className={recordStyles.sectionContent}>{children}</div></section>
}

function Facts({ fields }) {
  return <dl className={recordStyles.definition}>{fields.map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
}

function TermField({ value, change }) {
  return <SemesterField value={value} onChange={event => change(event.target.value)} />
}

function BoardTable({ slots, term, showClass = false }) {
  return <AcademicLedger rowKey="key" dataSource={slots} emptyText="Không có bảng điểm phù hợp trong học kỳ này" pagination={pagination} scroll={{ x: 590 }} columns={[
    { title: 'Lớp', render: (_, slot) => showClass ? <TeacherLink to="classes" query={{ semester: term, classId: slot.group.id }}>{slot.group.name}</TeacherLink> : slot.group.name },
    { title: 'Môn học', render: (_, slot) => slot.subject.name },
    { title: 'Đủ điểm', align: 'right', render: (_, slot) => slot.completed + '/' + slot.roster.length },
    { title: 'Trạng thái', render: (_, slot) => stateLabels[slot.state] },
    { title: 'Quyền', render: (_, slot) => (slot.writable ? 'Nhập điểm' : 'Chỉ xem') + (slot.granted ? ' · Được cấp thêm' : '') },
    { title: 'Bảng điểm', render: (_, slot) => <TeacherLink to="grades" query={{ semester: term, classId: slot.group.id, subjectId: slot.subject.id }}>
      {slot.writable ? 'Mở bảng điểm' : 'Xem bảng điểm'}
    </TeacherLink> },
  ]} />
}

function Overview({ scope, term, setTerm }) {
  const teaching = scope.slots.filter(slot => !slot.homeroomOnly)
  const assigned = teaching.filter(slot => !slot.granted)
  const pending = teaching.filter(slot => slot.writable && slot.roster.length > 0 && slot.state !== 'complete')
  return <>
    <Heading title="Tổng quan" actions={<TermField value={term} change={setTerm} />} />
    <div className={dashboardStyles.kpis}>
      {[['Lớp giảng dạy', new Set(assigned.map(slot => slot.group.id)).size, 'classes', { view: 'teaching' }],
        ['Môn phụ trách', new Set(assigned.map(slot => slot.subject.id)).size, 'classes', { view: 'teaching' }],
        ['Lớp chủ nhiệm', scope.homerooms.map(group => group.name).join(', ') || '—', 'classes', { view: 'homeroom' }],
        ['Bảng điểm chưa hoàn thành', pending.length, 'grades', { status: 'incomplete' }]].map(([label, value, to, query]) =>
        <TeacherLink key={label} className={dashboardStyles.kpi} to={to} query={{ semester: term, ...query }}>
          <span>{label}</span><strong>{value}</strong>
        </TeacherLink>)}
    </div>
    {scope.homerooms.length > 0 && <section className={styles.dataSurface}>
      <AcademicToolbar actions={<TeacherLink to="classes" query={{ semester: term, classId: scope.homerooms[0].id, view: 'homeroom' }}>Hồ sơ lớp chủ nhiệm</TeacherLink>}>
        <h2>Lớp chủ nhiệm</h2>
      </AcademicToolbar>
      <RosterSummary scope={scope} />
    </section>}
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<TeacherLink to="grades" query={{ semester: term }}>Xem bảng điểm</TeacherLink>}><h2>Tiến độ nhập điểm</h2></AcademicToolbar>
      {teaching.length ? <BoardTable slots={teaching} term={term} showClass /> : <EmptyState title="Chưa có phân công giảng dạy trong học kỳ này" />}
    </section>
    <section className={styles.dataSurface}>
      <AcademicToolbar><h2>Bảng điểm cần hoàn thành</h2></AcademicToolbar>
      {pending.length ? <BoardTable slots={pending} term={term} showClass /> : <EmptyState title="Không có bảng điểm cần hoàn thành" />}
    </section>
  </>
}

function RosterSummary({ scope }) {
  return <AcademicLedger rowKey="id" dataSource={scope.homerooms} pagination={false} columns={[
    { title: 'Lớp', dataIndex: 'name' }, { title: 'Khối', dataIndex: 'level' },
    { title: 'Sĩ số', render: (_, group) => scope.students.filter(row => row.classId === group.id).length },
  ]} />
}

function Roster({ students, term, classes }) {
  return <AcademicLedger rowKey="id" dataSource={students} emptyText="Không tìm thấy học sinh phù hợp trong phạm vi phụ trách"
    pagination={pagination} scroll={{ x: 400 }} columns={[
    { title: 'Mã học sinh', dataIndex: 'id', className: recordStyles.metadata },
    { title: 'Họ và tên', className: styles.recordName, render: (_, row) =>
      <TeacherLink to="students" query={{ semester: term, classId: row.classId, studentId: row.id }}>{row.name}</TeacherLink> },
    ...(classes ? [{ title: 'Lớp', render: (_, row) => find(classes, row.classId)?.name ?? '—' }] : []),
  ]} />
}

function Classes({ data, scope, term, setTerm, query, dto }) {
  const [search, setSearch] = useState('')
  const requested = query.get('classId')
  const [subjectId, setSubjectId] = useState(query.get('subjectId') ?? '')
  const view = query.get('view')
  const teaches = group => scope.slots.some(slot => slot.group.id === group.id && !slot.homeroomOnly)
  const rows = scope.classes.filter(group => normalize(group.name).includes(normalize(search)) &&
    (view !== 'homeroom' || scope.homerooms.includes(group)) && (view !== 'teaching' || teaches(group)) &&
    (!subjectId || scope.slots.some(slot => slot.group.id === group.id && slot.subject.id === subjectId)))
  const selected = requested ? find(scope.classes, requested) : undefined
  const slots = scope.slots.filter(slot => slot.group.id === selected?.id && (!subjectId || slot.subject.id === subjectId))
  const fullClass = scope.fullClasses.includes(selected)
  const roster = selected ? scope.students.filter(row => row.classId === selected.id) : []
  const selectedTerm = dto?.terms.find(row => String(row.number) === term)
  const server = selected && selectedTerm && { classId: serverIdOf('class', selected.id, selectedTerm.classes), termId: selectedTerm.id }
  const year = dto && dto.year.startYear + '–' + (dto.year.startYear + 1)
  return <>
    <Heading title="Lớp phụ trách" />
    <section className={styles.dataSurface}>
      <AcademicToolbar>
        <SearchField label="Tìm lớp" placeholder="Tên lớp" value={search} onChange={event => setSearch(event.target.value)} />
        <TermField value={term} change={next => { setTerm(next); setSubjectId('') }} />
        <SelectField label="Môn học" value={subjectId} onChange={event => setSubjectId(event.target.value)}>
          <option value="">Tất cả</option>{data.subjects.filter(subject => scope.slots.some(slot => slot.subject.id === subject.id)).map(subject =>
          <option key={subject.id} value={subject.id}>{subject.name}</option>)}</SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={rows} emptyText={scope.classes.length ? 'Không tìm thấy lớp phù hợp' : 'Chưa có lớp phụ trách trong học kỳ này'} pagination={pagination} scroll={{ x: 550 }} columns={[
        { title: 'Lớp', render: (_, group) => <TeacherLink to="classes" query={{ semester: term, classId: group.id, subjectId: subjectId || undefined, view }}>{group.name}</TeacherLink> },
        { title: 'Khối', dataIndex: 'level' },
        { title: 'Sĩ số', align: 'right', render: (_, group) => scope.students.filter(row => row.classId === group.id).length },
        { title: 'Phụ trách', render: (_, group) => [
          scope.homerooms.includes(group) ? 'Chủ nhiệm' : scope.fullClasses.includes(group) ? 'Xem cả lớp (được cấp thêm)' : '',
          ...scope.slots.filter(slot => slot.group.id === group.id && !slot.homeroomOnly)
            .map(slot => slot.subject.name + (slot.granted ? ' (được cấp thêm)' : '')),
        ].filter(Boolean).join(', ') },
      ]} />
    </section>
    {requested && !selected && <Alert type="warning" title="Lớp không thuộc phạm vi phụ trách trong học kỳ này." />}
    {selected && <>
      <div className={recordStyles.studentPage}><div className={recordStyles.dossier}>
        <RecordSection title={'Hồ sơ lớp ' + selected.name}><Facts fields={[
          ['Khối', selected.level], ['Sĩ số', roster.length],
          ['Giáo viên chủ nhiệm', find(data.teachers, selected.homeroom)?.name ?? 'Chưa phân công'],
        ]} /></RecordSection>
      </div></div>
      <section className={styles.dataSurface}><AcademicToolbar align="center" actions={
        <ClassRosterDownload group={selected} students={roster} term={term} year={year} server={server} />
      }><h2>Học sinh lớp {selected.name}</h2></AcademicToolbar>
        <Roster students={roster} term={term} />
      </section>
      <section className={styles.dataSurface}><AcademicToolbar><h2>Bảng điểm lớp {selected.name}</h2></AcademicToolbar>
        <BoardTable slots={slots} term={term} />
        {fullClass && <AcademicToolbar actions={<TeacherLink to="reports" query={{ semester: term, classId: selected.id }}>Xem kết quả học kỳ của lớp</TeacherLink>} />}
      </section>
      <section className={styles.dataSurface}>
        <AcademicToolbar><h2>Giáo viên bộ môn</h2></AcademicToolbar>
        <AcademicLedger rowKey="id" dataSource={data.subjects.filter(subject => data.assignments[slotKey(selected.id, subject.id, term)])}
          pagination={pagination} columns={[
            { title: 'Môn học', dataIndex: 'name' },
            { title: 'Giáo viên', render: (_, subject) => find(data.teachers, data.assignments[slotKey(selected.id, subject.id, term)])?.name ?? '—' },
          ]} />
      </section>
    </>}
  </>
}

function ResultsTable({ data, student, slots, term, homeroom }) {
  const rows = slots.filter(slot => slot.group.id === student.classId).map(slot => {
    const pair = data.marks[markKey(student.id, slot.subject.id, term)]
    const average = subjectAverage(pair)
    return { id: slot.subject.id, name: slot.subject.name, shortScore: pair?.[0], periodScore: pair?.[1], finalScore: pair?.[2], average, state: average == null ? 'Chưa đủ điểm' :
      reaches(average, currentRules(data, term).subjectPass) ? 'Đạt' : 'Chưa đạt' }
  })
  const result = homeroom ? semesterResult(data, student.id, term) : null
  return <>
    {result && <p>Trung bình học kỳ {term} · {displayScore(result.average)} · {result.average == null ? 'Chưa đủ điểm' : result.pass ? 'Đạt' : 'Chưa đạt'}</p>}
    <AcademicLedger rowKey="id" dataSource={rows} pagination={pagination} scroll={{ x: 420 }} columns={[
      { title: 'Môn học', render: (_, row) => <TeacherLink to="grades" query={{ classId: student.classId, subjectId: row.id, semester: term }}>{row.name}</TeacherLink> },
      { title: 'Điểm 15 phút', render: (_, row) => displayScore(row.shortScore) },
      { title: 'Điểm 1 tiết', render: (_, row) => displayScore(row.periodScore) },
      ...(data.finalTerms?.includes(String(term)) ? [{ title: 'Điểm cuối kỳ', render: (_, row) => displayScore(row.finalScore) }] : []),
      { title: 'Trung bình môn', render: (_, row) => displayScore(row.average) },
      { title: 'Kết quả', dataIndex: 'state' },
    ]} />
  </>
}

function Students({ data, scope, term, setTerm, query }) {
  const [search, setSearch] = useState('')
  const [classId, setClassId] = useState(query.get('classId') ?? '')
  const id = query.get('studentId')
  const selected = id ? find(scope.students, id) : undefined
  const rows = scope.students.filter(row => (!classId || row.classId === classId) && normalize(row.id + ' ' + row.name).includes(normalize(search)))
  return <>
    <Heading title="Học sinh" />
    <section className={styles.dataSurface}>
      <AcademicToolbar>
        <SearchField label="Tìm học sinh" placeholder="Tên hoặc mã học sinh" value={search} onChange={event => setSearch(event.target.value)} />
        <TermField value={term} change={next => { setTerm(next); setClassId('') }} />
        <SelectField label="Lớp" value={classId} onChange={event => setClassId(event.target.value)}>
          <option value="">Tất cả</option>{scope.classes.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
        </SelectField>
      </AcademicToolbar>
      <Roster students={rows} term={term} classes={scope.classes} />
    </section>
    {id && !selected && <Alert type="warning" title="Học sinh không thuộc phạm vi phụ trách." />}
    {selected && <div className={recordStyles.studentPage}><div className={recordStyles.dossier}>
      <RecordSection title={selected.name}><Facts fields={[
        ['Mã học sinh', selected.id], ['Lớp', <TeacherLink key="class" to="classes" query={{ semester: term, classId: selected.classId }}>{find(scope.classes, selected.classId)?.name}</TeacherLink>],
      ]} /></RecordSection>
      <RecordSection title="Kết quả học tập"><ResultsTable data={data} student={selected} slots={scope.slots} term={term}
        homeroom={scope.fullClasses.some(group => group.id === selected.classId)} /></RecordSection>
    </div></div>}
  </>
}

function Grades({ data, scope, term, setTerm, query, save, profile }) {
  const initialClass = query.get('classId')
  const initialSubject = query.get('subjectId')
  const [key, setKey] = useState(() => initialClass || initialSubject
    ? slotKey(initialClass, initialSubject, term) : '')
  const [draft, setDraft] = useState({})
  const [search, setSearch] = useState('')
  const [registerSearch, setRegisterSearch] = useState('')
  const status = query.get('status')
  const { confirmLeave } = useUnsavedChanges(Object.keys(draft).length > 0, 'Bỏ các thay đổi điểm chưa lưu?')
  const board = scope.slots.find(slot => slot.key === key)
  const register = scope.slots.filter(slot =>
    (status !== 'incomplete' || (slot.writable && slot.roster.length > 0 && slot.state !== 'complete')) &&
    normalize(slot.group.name + ' ' + slot.subject.name).includes(normalize(registerSearch)))
  function change(action) {
    confirmLeave(() => {
      setDraft({})
      setSearch('')
      action()
    })
  }
  return <>
    <Heading title={status === 'incomplete' ? 'Bảng điểm cần hoàn thành' : 'Bảng điểm'} />
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<span>{register.length} bảng điểm</span>}>
        <SearchField label="Tìm bảng điểm" placeholder="Tên lớp hoặc tên môn" value={registerSearch} onChange={event => setRegisterSearch(event.target.value)} />
        <TermField value={term} change={next => change(() => { setTerm(next); setKey('') })} />
      </AcademicToolbar>
      <BoardTable slots={register} term={term} />
    </section>
    <section className={styles.dataSurface}>
      <AcademicToolbar>
        <SelectField label="Lớp và môn học" value={board?.key ?? ''} onChange={event => change(() => setKey(event.target.value))}>
          <option value="">Chọn bảng điểm</option>{scope.slots.map(slot =>
            <option key={slot.key} value={slot.key}>{slot.group.name} · {slot.subject.name}{slot.writable ? '' : ' · Chỉ xem'}</option>)}
        </SelectField>
        <SearchField label="Tìm học sinh" placeholder="Tên hoặc mã học sinh" value={search} onChange={event => setSearch(event.target.value)} />
      </AcademicToolbar>
      {board ? <>
        <AcademicToolbar actions={<TeacherLink to="reports" query={{ classId: board.group.id, subjectId: board.subject.id, semester: term }}>Xem tổng kết môn</TeacherLink>}>
          <h2>{board.group.name} · {board.subject.name} · Học kỳ {term}</h2>
        </AcademicToolbar>
        {!board.writable && !data.closed && <Alert type="info" title="Bạn có quyền xem bảng điểm này." />}
        <GradeGrid key={board.key} data={data} save={save} rows={board.roster}
          classId={board.group.id} subjectId={board.subject.id} term={term} editing={board.writable}
          draft={board.writable ? draft : {}} setDraft={setDraft} search={search}
          renderStudent={row => <TeacherLink to="students" query={{ classId: board.group.id, studentId: row.id, semester: term }}>{row.name}</TeacherLink>}
          write={(current, batch) => saveTeacherGrades(current, profile.id, batch)} />
      </> : key ? <Alert type="warning" title="Bảng điểm không còn thuộc phạm vi phụ trách." /> :
        <EmptyState title={scope.slots.length ? 'Chọn lớp và môn để xem bảng điểm' : 'Chưa có bảng điểm trong phạm vi phụ trách'} />}
      {!board?.writable && Object.keys(draft).length > 0 &&
        <Button onClick={() => setDraft({})}>Hủy thay đổi chưa lưu</Button>}
    </section>
  </>
}

function Reports({ data, scope, term, setTerm, profile, query }) {
  const isHistory = query.get('view') === 'saved'
  const [type, setType] = useState(() => isHistory ? '' :
    query.has('classId') && !query.has('subjectId') ? 'semester' : 'subject')
  const [classId, setClassId] = useState(query.get('classId') ?? '')
  const [subjectId, setSubjectId] = useState(query.get('subjectId') ?? '')
  const [savedId, setSavedId] = useState('')
  const [previewReport, setPreviewReport] = useState(null)
  const classes = !isHistory && type === 'semester' ? scope.fullClasses : scope.classes
  const group = find(classes, classId)
  const slots = scope.slots.filter(slot => !classId || slot.group.id === classId)
  const selectedSlot = group && slots.find(slot => slot.subject.id === subjectId)
  const homeroom = group && scope.fullClasses.includes(group)
  const saved = data.reports.filter(report => report.term === term && (!type || report.type === type) &&
    (!subjectId || report.subjectId === subjectId)).flatMap(report => {
    const rows = teacherReportRows(report, scope).filter(row => !classId || row.id === classId)
    return rows.length ? [{ ...report, rows }] : []
  })
  const record = isHistory ? find(saved, savedId) :
    group && (type === 'subject' ? selectedSlot : homeroom) ?
      reportDraft({ ...data, classes: [group] }, { type, term, subjectId: subjectId || undefined }) : null
  const report = record ? {
    ...record,
    name: isHistory ? 'Báo cáo trong phạm vi phụ trách' : 'Tổng kết học tập trong phạm vi phụ trách',
    documentTitle: 'Kết quả học tập',
    semester: term,
    scopeLabel: 'Phạm vi phụ trách · ' + profile.name,
  } : null
  const allowedPreview = previewReport && report && previewReport.rows.every(row => report.rows.some(current => current.id === row.id))
  const missing = report?.rows.reduce((total, row) => total + (row.missing ?? 0), 0)
  function resetPreview(action) {
    setPreviewReport(null)
    setSavedId('')
    action()
  }
  return <>
    <Heading title={isHistory ? 'Lịch sử báo cáo' : 'Tổng kết học tập'} actions={report && <Button type="primary" onClick={() => {
      setPreviewReport({ ...report, createdAt: report.createdAt ?? new Date().toISOString() })
    }}>Xem bản xuất</Button>} />
    <section className={styles.dataSurface}>
      <AcademicToolbar>
        <TermField value={term} change={value => resetPreview(() => { setTerm(value); setClassId(''); setSubjectId('') })} />
        <SelectField label="Loại tổng kết" value={type} onChange={event => resetPreview(() => {
          setType(event.target.value); setClassId(''); setSubjectId('')
        })}>
          {isHistory && <option value="">Tất cả loại báo cáo</option>}
          <option value="subject">Theo môn học</option><option value="semester">Theo học kỳ</option>
        </SelectField>
        <SelectField label="Lớp" value={group?.id ?? ''} onChange={event => resetPreview(() => { setClassId(event.target.value); setSubjectId('') })}>
          <option value="">{isHistory ? 'Tất cả lớp phụ trách' : 'Chọn lớp'}</option>
          {classes.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField>
        {type === 'subject' && <SelectField label="Môn học" value={subjectId} onChange={event => resetPreview(() => setSubjectId(event.target.value))}>
          <option value="">{isHistory ? 'Tất cả môn học' : 'Chọn môn học'}</option>
          {data.subjects.filter(subject => slots.some(slot => slot.subject.id === subject.id)).map(subject =>
            <option key={subject.id} value={subject.id}>{subject.name}</option>)}
        </SelectField>}
        {isHistory && <SelectField label="Chọn báo cáo" value={savedId} onChange={event => { setSavedId(event.target.value); setPreviewReport(null) }}>
          <option value="">Chọn báo cáo đã lưu</option>{saved.map(row => <option key={row.id} value={row.id}>
            {row.subjectName ?? 'Tổng kết học kỳ'} · {new Date(row.createdAt).toLocaleString('vi-VN')}
          </option>)}
        </SelectField>}
      </AcademicToolbar>
      {report ? <><AcademicLedger rowKey="key" dataSource={reportTableRows(report).map((cells, index) => ({ key: report.rows[index].id, cells }))} pagination={pagination} scroll={{ x: 540 }}
        columns={reportColumns.map((title, index) => ({ title, align: index > 1 ? 'right' : 'left', render: (_, row) => row.cells[index] }))} />
        <AcademicToolbar actions={!isHistory && (selectedSlot ?
          <TeacherLink to="grades" query={{ semester: term, classId, subjectId }}>Xem chi tiết bảng điểm</TeacherLink> :
          <TeacherLink to="students" query={{ semester: term, classId }}>Xem kết quả học sinh</TeacherLink>)}>
          <span>{missing} lượt chưa đủ điểm · Tỉ lệ đạt tính trên sĩ số từng lớp</span>
        </AcademicToolbar></> :
        <EmptyState title={isHistory ? (saved.length ? 'Chọn báo cáo để xem' : 'Chưa có báo cáo thuộc phạm vi phụ trách và bộ lọc') :
          !classes.length ? (type === 'semester' ? 'Chưa được phân công chủ nhiệm' : 'Chưa có lớp phụ trách trong học kỳ này') :
            !group ? 'Chọn lớp để xem tổng kết' : 'Chọn môn học thuộc phạm vi phụ trách'} />}
    </section>
    <ReportPreviewModal report={allowedPreview ? previewReport : null} reports={[]}
      onClose={() => setPreviewReport(null)} createDocument={createReportDocument} />
  </>
}

function Profile({ data, profile, scope, term, setTerm }) {
  const account = accountsOf(data).find(row => row.role === 'TEACHER' && row.profileId === profile.id)
  const teaching = scope.slots.filter(slot => !slot.homeroomOnly && !slot.granted)
  return <>
    <Heading title="Hồ sơ cá nhân" record actions={<TermField value={term} change={setTerm} />} />
    <div className={recordStyles.studentPage}><div className={recordStyles.dossier}>
      <RecordSection title="Thông tin cá nhân"><Facts fields={ [['Mã giáo viên', profile.id], ['Họ và tên', profile.name]] } /></RecordSection>
      <RecordSection title="Liên hệ và tài khoản"><Facts fields={[
        ['Email (cá nhân)', profile.email || '—'], ['Tên đăng nhập', account?.username ?? 'Chưa liên kết tài khoản'],
        ['Email tài khoản', account?.email || '—'],
      ]} /></RecordSection>
      <RecordSection title="Phân công giảng dạy">
        {teaching.length ? <BoardTable slots={teaching} term={term} showClass /> : <EmptyState title="Chưa có phân công giảng dạy trong học kỳ này" />}
      </RecordSection>
      <RecordSection title="Phân công chủ nhiệm">
        {scope.homerooms.length ? scope.homerooms.map(group => <TeacherLink key={group.id} to="classes"
          query={{ classId: group.id, semester: term, view: 'homeroom' }}>{group.name}</TeacherLink>) : 'Chưa được phân công chủ nhiệm'}
      </RecordSection>
      {scope.permissions.length > 0 && <RecordSection title="Quyền được cấp thêm">
        <ul className={styles.bareList}>{scope.permissions.map(row => <li key={row.id}>
          <TeacherLink to="classes" query={{ classId: row.classId, semester: term }}>{find(scope.classes, row.classId)?.name ?? row.classId}</TeacherLink>
          <span>{row.subjectId ? (find(data.subjects, row.subjectId)?.name ?? row.subjectId) + ' · ' : ''}{permissionTypes[row.type]}</span>
        </li>)}</ul>
      </RecordSection>}
    </div></div>
  </>
}

const screens = { dashboard: Overview, classes: Classes, students: Students, grades: Grades, reports: Reports, profile: Profile }

function TeacherScreen({ route, identity, search }) {
  const { profile, remote } = identity
  const query = new URLSearchParams(search)
  const [term, setTerm] = useState(['1', '2'].includes(query.get('semester')) ? query.get('semester') : remote?.currentTerm ?? '1')
  const [error, setError] = useState('')
  const alertRef = useRef(null)
  // Lưới điểm nằm cuối trang nên cuộn tới thông báo lỗi để người nhập thấy ngay.
  useEffect(() => {
    if (error) alertRef.current?.scrollIntoView({ block: 'center' })
  }, [error])
  const dto = remote?.dto
  const data = useMemo(() => dto ? toTeacherData(dto, term) : identity.data, [dto, term, identity.data])
  const Screen = screens[route.key]
  const scope = teacherScope(data, profile.id, term)
  async function save(update) {
    try {
      await (remote ? remote.save(term, update) : identity.save(update))
      setError('')
      return true
    } catch (problem) {
      setError(problem.message)
      return false
    }
  }
  return <>
    {error && <div ref={alertRef}><Alert type="error" title={error} closable onClose={() => setError('')} /></div>}
    {data.closed && <Alert type="info" showIcon title={`Học kỳ ${term} đã chốt. Bạn chỉ xem được điểm và báo cáo, không sửa được.`} />}
    <Screen data={data} profile={profile} scope={scope} term={term} setTerm={setTerm} query={query} save={save} dto={dto} />
  </>
}

// Có token đăng nhập thì đọc và lưu dữ liệu thật qua máy chủ, chưa có thì dùng dữ liệu demo trong trình duyệt.
export default function TeacherWorkspace({ route }) {
  const demo = useOutletContext()
  const { search, pathname } = useLocation()
  const token = useApiToken()
  const remote = useServerTeacher(Boolean(token), pathname + search)
  const identity = !token ? demo : { profile: remote.dto && { ...remote.dto.teacher, id: feId('teacher', remote.dto.teacher.id) }, remote,
    loadError: remote.status === 'error', refresh: remote.reload }
  return <div className={styles.workspace}>
    {identity.loadError ? <ErrorState title="Không đọc được dữ liệu học vụ" description={token ? remote.error : undefined} onRetry={identity.refresh} /> :
      token && remote.status === 'loading' ? <><Heading title={route.title} /><Alert type="info" showIcon title="Đang tải dữ liệu…" /></> :
      identity.profile ? <TeacherScreen key={identity.profile.id + pathname + search} route={route} identity={identity} search={search} /> :
        <><Heading title={route.title} /><EmptyState title="Hồ sơ giáo viên không còn khả dụng" /></>}
  </div>
}
