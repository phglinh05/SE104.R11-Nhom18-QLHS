import { useEffect, useRef, useState } from 'react'
import { Alert, Button } from 'antd'
import { AcademicGrid, AcademicLedger, AcademicLink, AcademicToolbar, Heading, NoResults, SelectField, SemesterOptions, SearchField } from './academicUi.jsx'
import { boardStatus, checkGradeDraft, classIn, currentRules, displayScore, find, gradeLevels, inRange, isClosedTerm, markKey, normalize, parseScore as toScore, rangeText, saveGradeboard, scoreColumns, scoreTypesOf, slotKey, subjectAverage } from './academicData.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './Academics.module.css'

const statusLabels = { empty: 'Chưa nhập', partial: 'Chưa đủ điểm', complete: 'Đã đủ điểm' }

export function GradeGrid({ data, save, rows, classId, subjectId, term, editing, status, draft, setDraft, search = '', write = saveGradeboard, renderStudent }) {
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const baseline = useRef({})
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const cellKey = row => markKey(row.id, subjectId, term)
  const policy = currentRules(data)
  const types = scoreTypesOf(data, term)
  const scoreLabels = scoreColumns(types).map(column => column.label)
  const wrong = score => score !== null && !inRange(score, policy)
  const pair = row => draft[row.id] ?? scoreLabels.map((_, column) => String(data.marks[cellKey(row)]?.[column] ?? ''))
  const visible = rows.filter(row => (status !== 'incomplete' || subjectAverage(data.marks[cellKey(row)], types) == null) &&
    normalize(row.id + ' ' + row.name).includes(normalize(search)))
  const completed = rows.filter(row => subjectAverage(data.marks[cellKey(row)], types) != null).length
  const dirty = Object.keys(draft).length > 0
  const invalid = Object.values(draft).some(values => values.map(toScore).some(wrong))

  // `save` có thể trả về Promise (chờ máy chủ). Chỉ bỏ bản nháp khi đã lưu thành công.
  async function submit() {
    const batch = { classId, subjectId, term, draft }
    setSaving(true)
    const ok = await save(current => {
      checkGradeDraft(current, batch, baseline.current)
      return write(current, batch)
    })
    if (!mounted.current) return
    setSaving(false)
    if (ok) { setDraft({}); setFeedback('Đã lưu bảng điểm.') }
  }

  function move(event, rowIndex, column) {
    const offsets = { ArrowDown: [1, 0], ArrowUp: [-1, 0], Enter: [event.shiftKey ? -1 : 1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }
    const offset = offsets[event.key]
    if (!offset) return
    const next = event.currentTarget.closest('table').querySelector(
      '[data-cell="' + (rowIndex + offset[0]) + '-' + (column + offset[1]) + '"]')
    if (next) { event.preventDefault(); next.focus(); next.select() }
  }

  return <>
    <div className={styles.context}><strong>{completed}/{rows.length} học sinh đủ điểm</strong>
      <span className={dirty ? styles.pending : undefined} aria-live="polite">{saving ? 'Đang lưu…' : dirty ? 'Có thay đổi chưa lưu' : feedback || 'Điểm ' + rangeText(policy)}</span></div>
    {invalid && <Alert title={'Kiểm tra các ô điểm được đánh dấu. Điểm hợp lệ ' + rangeText(policy) + ', tối đa 2 chữ số thập phân.'} type="error" />}
    {visible.length ? <div className={styles.gradeGrid}><AcademicGrid label="Lưới điểm học sinh">
      <thead><tr><th scope="col">STT</th><th scope="col">Mã học sinh</th><th scope="col">Họ và tên</th>{scoreLabels.map(label => <th key={label} scope="col" className={styles.numeric}>{label}</th>)}<th scope="col" className={styles.resultCell}>TBM</th></tr></thead>
        <tbody>{visible.map((row, index) => {
          const values = pair(row)
          return <tr key={row.id}><td className={styles.numeric}>{index + 1}</td><td>{row.id}</td><th scope="row">{renderStudent ? renderStudent(row) : <AcademicLink to="studentDetail" id={row.id} query={{ view: 'results', semester: term }}>{row.name}</AcademicLink>}</th>
            {values.map((value, column) => {
              const score = toScore(value)
              return <td className={styles.numeric} key={scoreLabels[column]}>{editing ? <input
                aria-label={row.name + ' · ' + scoreLabels[column]} aria-invalid={wrong(score)}
                data-cell={index + '-' + column} inputMode="decimal" value={value} readOnly={saving}
                onKeyDown={event => move(event, index, column)}
                onChange={event => {
                  const next = values.map((item, cell) => cell === column ? event.target.value : item)
                  if (!Object.hasOwn(draft, row.id)) baseline.current[row.id] = data.marks[cellKey(row)] ?? scoreLabels.map(() => null)
                  const original = baseline.current[row.id]
                  const draftRows = { ...draft, [row.id]: next }
                  if (next.every((value, i) => toScore(value) === original[i])) delete draftRows[row.id]
                  setDraft(draftRows)
                }} />
                : displayScore(score)}</td>
            })}
            <td className={styles.resultCell}>{displayScore(subjectAverage(values.map(toScore), types))}</td>
          </tr>
        })}</tbody>
    </AcademicGrid></div> : <NoResults>Không có học sinh trong danh sách này</NoResults>}
    {editing && <div className={styles.gridActions}><Button type="primary" disabled={!dirty || invalid} loading={saving} onClick={submit}>Lưu bảng điểm</Button>
      <Button disabled={!dirty || saving} onClick={() => setDraft({})}>Hủy thay đổi</Button></div>}
  </>
}

function GradeEditor({ data, save, query }) {
  const [level, setLevel] = useState(query.get('gradeLevel') ?? '')
  const [classId, setClassId] = useState(find(data.classes, query.get('classId'))?.id ?? data.classes.find(row => !level || row.level === level)?.id ?? '')
  const [subjectId, setSubjectId] = useState(find(data.subjects, query.get('subjectId'))?.id ?? data.subjects.find(row => row.active)?.id ?? '')
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  const [status, setStatus] = useState(query.get('status') ?? '')
  const [draft, setDraft] = useState({})
  const dirty = Object.keys(draft).length > 0
  const subject = find(data.subjects, subjectId)
  const teacher = find(data.teachers, data.assignments[slotKey(classId, subjectId, term)])
  const closed = isClosedTerm(data, term)
  const entering = subject?.active && !closed
  const { confirmLeave } = useUnsavedChanges(dirty, 'Bỏ các thay đổi điểm chưa lưu?')

  function changeContext(setValue) {
    return event => {
      const { value } = event.target
      confirmLeave(() => {
        setDraft({})
        setValue(value)
      })
    }
  }

  return <>
    <Heading title={entering ? 'Nhập bảng điểm' : closed ? 'Bảng điểm đã chốt' : 'Bảng điểm lịch sử'} actions={
      <AcademicLink to="grades" query={{ classId, subjectId, semester: term }}>Quản lý bảng điểm</AcademicLink>}>
      <p>{find(data.classes, classId)?.name} · {subject?.name} · Học kỳ {term} · {teacher?.name ?? 'Chưa phân công giáo viên'}</p>
    </Heading>
    <section className={styles.dataSurface} aria-label="Bảng điểm môn">
      <AcademicToolbar>
        <SelectField label="Khối" value={level} onChange={changeContext(value => {
          setLevel(value)
          setClassId(data.classes.find(row => !value || row.level === value)?.id ?? '')
        })}><option value="">Tất cả</option>{gradeLevels.map(value => <option key={value}>{value}</option>)}</SelectField>
        <SelectField label="Lớp" value={classId} onChange={changeContext(setClassId)}>{data.classes.filter(row => !level || row.level === level).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</SelectField>
        <SelectField label="Môn" value={subjectId} onChange={changeContext(setSubjectId)}>{data.subjects.map(row => <option key={row.id} value={row.id}>{row.name}{row.active ? '' : ' · Ngừng'}</option>)}</SelectField>
        <SelectField label="Học kỳ" value={term} onChange={changeContext(setTerm)}><SemesterOptions /></SelectField>
        {!entering && <SelectField label="Trạng thái" value={status} onChange={event => setStatus(event.target.value)}><option value="">Tất cả</option><option value="incomplete">Chưa đủ điểm</option></SelectField>}
      </AcademicToolbar>
      {!entering && <Alert type="info" title={closed ? 'Học kỳ ' + term + ' đã chốt. Muốn sửa điểm thì mở lại học kỳ ở trang Xét lên lớp.' : 'Môn đã ngừng áp dụng. Chỉ xem điểm lịch sử.'} />}
      <GradeGrid key={[classId, subjectId, term].join('/')} data={data} save={save} rows={data.students.filter(row => classIn(row, term) === classId)}
        classId={classId} subjectId={subjectId} term={term} status={status} editing={entering}
        draft={draft} setDraft={setDraft} />
    </section>
    {!dirty && <AcademicLink to="subjectReport" query={{ semester: term, subjectId, gradeLevel: find(data.classes, classId)?.level }}>Tổng kết môn</AcademicLink>}
  </>
}

function GradeRegister({ data, query }) {
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  const [level, setLevel] = useState(query.get('gradeLevel') ?? '')
  const [classId, setClassId] = useState(query.get('classId') ?? '')
  const [subjectId, setSubjectId] = useState(query.get('subjectId') ?? '')
  const [status, setStatus] = useState(query.get('status') ?? '')
  const [search, setSearch] = useState('')
  const groups = data.classes.filter(group => (!level || group.level === level) && (!classId || group.id === classId))
  const subjects = data.subjects.filter(subject => !subjectId || subject.id === subjectId)
  const rows = groups.flatMap(group => {
    const roster = data.students.filter(student => classIn(student, term) === group.id)
    return subjects.flatMap(subject => {
      const key = slotKey(group.id, subject.id, term)
      const marks = roster.map(student => data.marks[markKey(student.id, subject.id, term)])
      if (!subject.active && !marks.some(Boolean) && !data.assignments[key]) return []
      const state = boardStatus(marks, scoreTypesOf(data, term))
      const teacher = find(data.teachers, data.assignments[key])?.name ?? ''
      if ((status && (status === 'incomplete' ? state === 'complete' : state !== status)) ||
        !normalize(group.name + ' ' + subject.name + ' ' + teacher).includes(normalize(search))) return []
      return [{ key, group, subject, teacher, state }]
    })
  })
  return <>
    <Heading title="Quản lý bảng điểm" />
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<span>{rows.length} bảng điểm</span>}>
        <SearchField label="Tìm bảng điểm" placeholder="Lớp, môn hoặc giáo viên" value={search} onChange={event => setSearch(event.target.value)} />
        <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}><SemesterOptions /></SelectField>
        <SelectField label="Khối" value={level} onChange={event => { setLevel(event.target.value); setClassId('') }}>
          <option value="">Tất cả</option>{gradeLevels.map(item => <option key={item}>{item}</option>)}
        </SelectField>
        <SelectField label="Lớp" value={classId} onChange={event => setClassId(event.target.value)}>
          <option value="">Tất cả</option>{data.classes.filter(row => !level || row.level === level).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField>
        <SelectField label="Môn" value={subjectId} onChange={event => setSubjectId(event.target.value)}>
          <option value="">Tất cả</option>{data.subjects.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField>
        <SelectField label="Trạng thái" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">Tất cả</option><option value="incomplete">Chưa hoàn thiện</option>
          {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="key" dataSource={rows} emptyText="Không tìm thấy bảng điểm phù hợp với bộ lọc"
        scroll={{ x: 640 }} pagination={{ pageSize: 10, hideOnSinglePage: true }} columns={[
        { title: 'Lớp', render: (_, row) => <AcademicLink to="classDetail" id={row.group.id}>{row.group.name}</AcademicLink> },
        { title: 'Môn học', className: styles.recordName, render: (_, row) => row.subject.name },
        { title: 'Học kỳ', render: () => term },
        { title: 'Giáo viên', render: (_, row) => row.teacher || 'Chưa phân công' },
        { title: 'Trạng thái', render: (_, row) => statusLabels[row.state] },
        { title: 'Thao tác', render: (_, row) => <AcademicLink to="gradeEntry" query={{ classId: row.group.id, subjectId: row.subject.id, semester: term }}>Mở bảng điểm</AcademicLink> },
      ]} />
    </section>
  </>
}

export function Gradebook({ route, ...props }) {
  return route === 'gradeEntry' ? <GradeEditor {...props} /> : <GradeRegister {...props} />
}
