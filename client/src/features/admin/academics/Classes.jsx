import { useState } from 'react'
import { Alert, Button, Checkbox, Popconfirm } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import navigation from '../../../styles/navigation.module.css'
import { AcademicLedger, AcademicLink, AcademicToolbar, Heading, NoResults, SearchField, SelectField } from './academicUi.jsx'
import { assignRoster, currentRules, find, fitsLevel, normalize, removeClass } from './academicData.js'
import { devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import ClassRosterDownload from '../../reports/ClassRosterDownload.jsx'
import { serverIdOf } from './serverAcademicData.js'
import { Promotion } from './Promotion.jsx'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import shared from './Academics.module.css'
import styles from './Classes.module.css'

const compare = (a, b) => a.localeCompare(b, 'vi', { numeric: true })
const levelsOf = classes => [...new Set(classes.map(group => group.level))].sort(compare)
const matches = (value, query) => normalize(value).includes(normalize(query))

function Capacity({ size, limit }) {
  return size > limit ? <span className={styles.over}>Vượt {size - limit}</span> : limit - size
}

function DeleteClass({ group, save, onDeleted, ...props }) {
  return <Popconfirm title={'Xóa lớp ' + group.name + '?'} description="Phân công giáo viên của lớp cũng bị xóa. Lớp còn học sinh hoặc đã có trong báo cáo thì không xóa được."
    okText="Xóa" cancelText="Hủy" onConfirm={async () => { if (await save(current => removeClass(current, group.id))) onDeleted?.() }}>
    <Button danger {...props}>{props.children ?? 'Xóa'}</Button>
  </Popconfirm>
}

function ClassRegister({ data, save, query }) {
  const limit = currentRules(data).capacity
  const [level, setLevel] = useState('')
  const [search, setSearch] = useState('')
  const [homeroom, setHomeroom] = useState(query.get('homeroomStatus') ?? '')
  const [capacity, setCapacity] = useState('')
  const sizes = new Map()
  for (const { classId } of data.students) sizes.set(classId, (sizes.get(classId) ?? 0) + 1)
  const rows = data.classes.map(group => ({
    ...group,
    size: sizes.get(group.id) ?? 0,
    teacher: find(data.teachers, group.homeroom)?.name ?? '',
  })).filter(group =>
    (!level || group.level === level) &&
    matches(group.name + ' ' + group.teacher, search) &&
    (!homeroom || Boolean(group.teacher) === (homeroom === 'assigned')) &&
    (!capacity || (capacity === 'open' ? group.size < limit : capacity === 'full' ? group.size === limit : group.size > limit)),
  )
  return <>
    <Heading title="Danh sách lớp" />
    <section className={styles.register} aria-label="Sổ lớp học">
      <div className={styles.views} role="group" aria-label="Khối lớp">
        {['', ...levelsOf(data.classes)].map(value => <button className={navigation.item} type="button" key={value}
          aria-pressed={level === value} onClick={() => setLevel(value)}>{value ? 'Khối ' + value : 'Tất cả lớp'}</button>)}
      </div>
      <AcademicToolbar actions={<span aria-live="polite" className={styles.caption}>{rows.length} lớp</span>}>
        <SearchField label="Tìm lớp hoặc giáo viên chủ nhiệm" placeholder="Tên lớp hoặc giáo viên chủ nhiệm" value={search} allowClear onChange={event => setSearch(event.target.value)} />
        <SelectField label="Chủ nhiệm" value={homeroom} onChange={event => setHomeroom(event.target.value)}>
          <option value="">Tất cả</option><option value="assigned">Đã phân công</option><option value="unassigned">Chưa phân công</option>
        </SelectField>
        <SelectField label="Tình trạng sĩ số" value={capacity} onChange={event => setCapacity(event.target.value)}>
          <option value="">Tất cả</option><option value="open">Còn chỗ</option><option value="full">Đủ sĩ số</option><option value="over">Vượt sĩ số</option>
        </SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={rows} emptyText={data.classes.length ? 'Không tìm thấy lớp phù hợp với bộ lọc' : 'Chưa có lớp học'}
        pagination={false} scroll={{ x: 670 }}
        locale={{ emptyText: <NoResults>Không có lớp phù hợp với bộ lọc</NoResults> }} columns={[
          { title: 'STT', width: 58, align: 'right', render: (_, row, i) => i + 1 },
          { title: 'Tên lớp', className: shared.recordName, sorter: (a, b) => compare(a.name, b.name),
            render: (_, row) => <AcademicLink to="classDetail" id={row.id}>{row.name}</AcademicLink> },
          { title: 'Khối', width: 80, dataIndex: 'level', sorter: (a, b) => compare(a.level, b.level) },
          { title: 'Giáo viên chủ nhiệm', sorter: (a, b) => compare(a.teacher, b.teacher), render: (_, row) => row.teacher || 'Chưa phân công' },
          { title: 'Sĩ số', align: 'right', width: 100, sorter: (a, b) => a.size - b.size, render: (_, row) => row.size + '/' + limit },
          { title: 'Còn trống', align: 'right', width: 100, render: (_, row) => <Capacity size={row.size} limit={limit} /> },
          { title: 'Thao tác', width: 90, align: 'right', render: (_, row) => <DeleteClass type="link" group={row} save={save} /> },
        ]} />
    </section>
  </>
}

function ClassRecord({ group, data, save, dto }) {
  const navigate = useNavigate()
  const limit = currentRules(data).capacity
  const selectedTerm = dto?.terms.find(term => term.id === dto.currentTermId)
  const term = selectedTerm && String(selectedTerm.number)
  const roster = data.students.filter(student => (term ? student.termClasses[term] : student.classId) === group.id)
  const year = dto && dto.year.startYear + '–' + (dto.year.startYear + 1)
  const server = selectedTerm && { classId: serverIdOf('class', group.id, dto.classes), termId: selectedTerm.id }
  const teacher = find(data.teachers, group.homeroom)
  return <>
    <header className={styles.recordHeader}>
      <div className={styles.recordOverview}>
        <div className={styles.recordIdentity}>
          <h1>Lớp {group.name}</h1>
          <p>Khối {group.level} <span aria-hidden="true">·</span> Chủ nhiệm {teacher
            ? <AcademicLink to="teachers" query={{ teacherId: teacher.id }}>{teacher.name}</AcademicLink> : 'chưa phân công'}</p>
        </div>
        <dl className={styles.facts}>
          <div><dt>Sĩ số hiện tại</dt><dd>{roster.length}<span className={styles.capacityLimit} aria-label={' trên tối đa ' + limit}> / {limit}</span></dd></div>
          <div><dt>Chỗ còn trống</dt><dd><Capacity size={roster.length} limit={limit} /></dd></div>
        </dl>
      </div>
      <div className={styles.recordActions}>
        <div className={shared.actions}>
          <AcademicLink primary to="classAssign" query={{ classId: group.id }}>Xếp lớp học sinh</AcademicLink>
          <AcademicLink to="teacherAssignments" query={{ view: 'homeroom', classId: group.id }}>Phân công chủ nhiệm</AcademicLink>
          <AcademicLink to="grades" query={{ classId: group.id }}>Bảng điểm lớp</AcademicLink>
          <AcademicLink to="subjects" query={{ classId: group.id }}>Danh mục môn học</AcademicLink>
        </div>
        <DeleteClass type="text" group={group} save={save} onDeleted={() => navigate(devWorkspacePath('ADMIN', 'classes'))}>Xóa lớp</DeleteClass>
      </div>
    </header>
    <section className={styles.register} aria-label="Danh sách thành viên">
      <AcademicToolbar align="center" actions={<ClassRosterDownload group={group} students={roster} term={term} year={year} server={server} />}>
        <h2>Danh sách thành viên</h2>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={roster} pagination={false} scroll={{ x: 620 }}
        locale={{ emptyText: <NoResults>Chưa có học sinh trong lớp</NoResults> }} columns={[
          { title: 'STT', align: 'right', width: 58, render: (_, row, i) => i + 1 },
          { title: 'Họ và tên', className: shared.recordName, render: (_, row) => <AcademicLink to="studentDetail" id={row.id}>{row.name}</AcademicLink> },
          { title: 'Giới tính', width: 90, dataIndex: 'gender' },
          { title: 'Năm sinh', width: 100, render: (_, row) => row.birth.slice(0, 4) },
          { title: 'Địa chỉ', dataIndex: 'address' },
        ]} />
    </section>
  </>
}

function ClassAssignment({ data, save, query }) {
  const limit = currentRules(data).capacity
  const preselectedClass = find(data.classes, query.get('classId')) ?? data.classes[0]
  const [level, setLevel] = useState(preselectedClass?.level ?? '')
  const [classId, setClassId] = useState(preselectedClass?.id ?? '')
  const [search, setSearch] = useState('')
  const [checked, setChecked] = useState(() => {
    const candidate = find(data.students, query.get('studentId'))
    return candidate && !candidate.classId && fitsLevel(candidate, preselectedClass?.level) ? [candidate.id] : []
  })
  const [draft, setDraft] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [submit, saving] = useSaving(save)
  const unsaved = draft.length > 0 || checked.length > 0
  const { confirmLeave } = useUnsavedChanges(unsaved, 'Danh sách xếp lớp có thay đổi chưa lưu. Rời màn hình?')

  const group = find(data.classes, classId)
  const members = data.students.filter(row => row.classId === classId)
  const eligible = data.students.filter(row => !row.classId && fitsLevel(row, group?.level) && !draft.includes(row.id))
  const available = eligible.filter(row => matches(row.id + ' ' + row.name, search))
  const projected = members.length + draft.length
  const selected = eligible.filter(row => checked.includes(row.id))

  function clear() {
    setDraft([])
    setChecked([])
    setFeedback(null)
  }

  function changeClass(nextLevel, nextId) {
    if (nextId === classId && nextLevel === level) return
    confirmLeave(() => {
      setLevel(nextLevel)
      setClassId(nextId)
      clear()
    })
  }

  function stage() {
    if (projected + selected.length > limit) {
      setFeedback({ type: 'error', title: 'Không đủ chỗ trống cho số học sinh đã chọn.' })
      return
    }
    setDraft([...draft, ...selected.map(row => row.id)])
    setChecked(checked.filter(id => !selected.some(row => row.id === id)))
    setFeedback(null)
  }

  async function commit() {
    if (!await submit(current => assignRoster(current, classId, draft))) return
    const count = draft.length
    clear()
    setFeedback({ type: 'success', title: 'Đã xếp lớp cho ' + count + ' học sinh.' })
  }

  return <>
    <Heading title="Xếp lớp học sinh" />
    <section className={styles.assignment} aria-label="Xếp lớp học sinh">
      <AcademicToolbar actions={group && <dl className={styles.facts} aria-live="polite">
        <div><dt>Sĩ số hiện tại</dt><dd>{members.length}</dd></div>
        <div><dt>Sĩ số tối đa</dt><dd>{limit}</dd></div>
        <div><dt>Còn trống</dt><dd><Capacity size={members.length} limit={limit} /></dd></div>
      </dl>}>
        <SelectField label="Khối" value={level} onChange={event => {
          const value = event.target.value
          changeClass(value, data.classes.find(row => row.level === value)?.id ?? '')
        }}>{levelsOf(data.classes).map(value => <option key={value}>{value}</option>)}</SelectField>
        <SelectField label="Lớp đích" value={classId} onChange={event => changeClass(level, event.target.value)}>
          {data.classes.filter(row => row.level === level).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField>
      </AcademicToolbar>
      {feedback && <Alert showIcon type={feedback.type} title={feedback.title} />}
      {group ? <>
        <div className={styles.panes}>
          <section className={styles.pane}>
            <header><h2>Học sinh chưa xếp lớp</h2><span className={styles.caption}>{available.length} học sinh</span></header>
            <SearchField label="Tìm học sinh" placeholder="Mã hoặc họ tên" value={search} onChange={event => setSearch(event.target.value)} />
            <ul className={styles.roster}>
              {available.map(row => <li key={row.id}>
                <Checkbox checked={checked.includes(row.id)} onChange={event => setChecked(current => event.target.checked
                  ? [...current, row.id] : current.filter(id => id !== row.id))}>{row.name}</Checkbox>
                <small>{row.id}</small>
              </li>)}
            </ul>
            {!available.length && <NoResults>Không có học sinh phù hợp</NoResults>}
            <div className={shared.actions}>
              <Button disabled={!selected.length} onClick={stage}>Bổ sung vào dự kiến ({selected.length})</Button>
              {checked.length > 0 && <Button type="text" onClick={() => setChecked([])}>Bỏ chọn</Button>}
            </div>
          </section>
          <section className={styles.pane}>
            <header><h2>Danh sách lớp {group.name}</h2><span className={styles.caption} aria-live="polite">Dự kiến {projected}/{limit}</span></header>
            {!projected && <NoResults>Chưa có thành viên</NoResults>}
            <ul className={styles.roster}>
              {members.map(row => <li key={row.id}>
                <AcademicLink to="studentDetail" id={row.id}>{row.name}</AcademicLink><small>Đã lưu</small>
              </li>)}
              {draft.map(id => {
                const student = find(data.students, id)
                return <li key={id} className={styles.proposed}>
                  <span>{student?.name ?? id} <small>Dự kiến</small></span>
                  <Button type="text" aria-label={'Hoàn tác bổ sung ' + (student?.name ?? id)} onClick={() => setDraft(draft.filter(item => item !== id))}>Hoàn tác</Button>
                </li>
              })}
            </ul>
          </section>
        </div>
        <div className={styles.commit}>
          <div className={shared.actions}>
            <Button type="primary" loading={saving} disabled={!draft.length} onClick={() => void commit()}>Lưu danh sách lớp</Button>
            <Button disabled={!unsaved} onClick={clear}>Hủy thay đổi</Button>
          </div>
          {unsaved && <span role="status">{draft.length} bổ sung dự kiến · Chưa lưu</span>}
          <AcademicLink to="classDetail" id={group.id}>Xem hồ sơ lớp</AcademicLink>
        </div>
      </> : <NoResults>Chưa có lớp để xếp học sinh</NoResults>}
    </section>
  </>
}

export function Classes({ route, data, save, query, year, reload, dto }) {
  const { id } = useParams()
  if (route === 'classPromotion') return <Promotion year={year} onChanged={reload} />
  if (route === 'classAssign') return <ClassAssignment data={data} save={save} query={query} />
  if (route === 'classDetail') {
    const group = find(data.classes, id)
    return group ? <ClassRecord group={group} data={data} save={save} dto={dto} /> : <NoResults>Không tìm thấy lớp</NoResults>
  }
  return <ClassRegister data={data} save={save} query={query} />
}
