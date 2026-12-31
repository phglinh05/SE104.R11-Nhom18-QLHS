import { useRef, useState } from 'react'
import { Alert, Button, Input, Popconfirm, Select, Tooltip, message } from 'antd'
import { Link, useNavigate } from 'react-router-dom'
import { OutlineIcon } from '../../../components/common/OutlineIcon.jsx'
import { devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import { AcademicGrid, AcademicLedger, AcademicLink, AcademicToolbar, Heading, NoResults, SearchField, SelectField, SemesterOptions } from './academicUi.jsx'
import { assignTeacher, find, isClosedTerm, newId, normalize, slotKey } from './academicData.js'
import { TeacherPermissions } from './TeacherPermissions.jsx'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './Academics.module.css'

const isActive = teacher => teacher.active !== false

function TeachingCell({ label, value, options, gradebookUrl, disabled, onSave }) {
  const [editing, setEditing] = useState(false)
  const trigger = useRef(null)
  const name = options.find(option => option.value === value)?.label ?? value

  function close(restoreFocus = false) {
    setEditing(false)
    if (restoreFocus) requestAnimationFrame(() => trigger.current?.focus())
  }

  return <div className={styles.teachingCell}>
    {editing ? <Select
      className={styles.teachingSelect}
      classNames={{ popup: { root: styles.teachingOptions } }}
      aria-label={label}
      autoFocus
      open
      value={value}
      options={options}
      popupMatchSelectWidth={224}
      showSearch={{ filterOption: (input, option) => normalize(option.label).includes(normalize(input)) }}
      getPopupContainer={() => document.body}
      onBlur={() => close()}
      onOpenChange={open => { if (!open) close() }}
      onInputKeyDown={event => {
        if (event.key === 'Escape') close(true)
      }}
      onChange={next => {
        if (next !== value) onSave(next)
        close(true)
      }}
    /> : <button ref={trigger} type="button" className={styles.teachingTrigger}
      aria-label={label + ': ' + name} aria-haspopup="listbox" disabled={disabled}
      title={name} onClick={() => setEditing(true)}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'Enter') {
          event.preventDefault()
          setEditing(true)
        }
      }}>
      <span className={value ? undefined : styles.muted}>{name}</span>
    </button>}
    {gradebookUrl && <Tooltip title="Bảng điểm">
      <Link className={styles.teachingGradeLink} to={gradebookUrl} aria-label={'Bảng điểm · ' + label}>
        <OutlineIcon path="M7 17 17 7 M7 7h10v10" size={16} />
      </Link>
    </Tooltip>}
  </div>
}

function Assignments({ data, save, query }) {
  const homeroom = query.get('view') === 'homeroom'
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  const [classId, setClassId] = useState(query.get('classId') ?? '')
  const [level, setLevel] = useState(query.get('gradeLevel') ?? '')
  const [subjectId, setSubjectId] = useState(query.get('subjectId') ?? '')
  const [teacherId, setTeacherId] = useState(query.get('teacherId') ?? '')
  const [filter, setFilter] = useState(query.get('status') ?? '')
  const [changed, setChanged] = useState(null)
  const [toast, toastContext] = message.useMessage()
  const options = [{ value: '', label: 'Chưa phân công' }, ...data.teachers.filter(isActive).map(row => ({ value: row.id, label: row.name }))]
  const groups = data.classes.filter(row => (!level || row.level === level) && (!classId || row.id === classId))
  const subjects = data.subjects.filter(row => (!subjectId || row.id === subjectId) && (row.active ||
    groups.some(group => data.assignments[slotKey(group.id, row.id, term)])))
  const currentTeacher = (group, subject) => subject ? data.assignments[slotKey(group.id, subject.id, term)] ?? '' : group.homeroom
  const visible = id => (!teacherId || id === teacherId) && (!filter || Boolean(id) === (filter === 'assigned'))

  function cell(group, subject) {
    const value = currentTeacher(group, subject)
    if (subject) {
      return <TeachingCell key={slotKey(group.id, subject.id, term)}
        label={group.name + ' · ' + subject.name}
        value={value} options={!value || options.some(option => option.value === value) ? options
          : [...options, { value, label: find(data.teachers, value)?.name + ' (đã ngừng)' }]} disabled={!subject.active || isClosedTerm(data, term)}
        gradebookUrl={value ? devWorkspacePath('ADMIN', 'gradeEntry', {
          query: { classId: group.id, subjectId: subject.id, semester: term },
        }) : undefined}
        onSave={async teacherId => {
          if (await save(current => assignTeacher(current, { classId: group.id, subjectId: subject.id, term, teacherId }),
            error => toast.error(error))) toast.success('Đã lưu phân công.')
        }}
      />
    }
    const key = group.id
    return <div className={styles.assignmentCell}>
      <select aria-label={group.name + ' · Chủ nhiệm'} value={value}
        aria-invalid={changed?.key === key && changed.ok === false} disabled={changed?.key === key && changed.ok === undefined}
        onChange={async event => {
          const teacherId = event.target.value
          setChanged({ key })
          setChanged({ key, ok: await save(current => assignTeacher(current, { classId: group.id, term, teacherId })) })
        }}>
        <option value="">Chưa phân công</option>
        {data.teachers.filter(row => isActive(row) || row.id === value).map(row => <option key={row.id} value={row.id}>{row.name}{isActive(row) ? '' : ' (đã ngừng)'}</option>)}
      </select>
      {changed?.key === key && <small role="status">{changed.ok === undefined ? 'Đang lưu…' : changed.ok ? 'Đã lưu' : 'Chưa lưu'}</small>}
    </div>
  }
  return <>
    {toastContext}
    <Heading title={homeroom ? 'Phân công chủ nhiệm' : 'Phân công giảng dạy'} />
    <section className={homeroom ? styles.dataSurface : `${styles.dataSurface} ${styles.teachingSurface}`} aria-label="Phân công giáo viên">
      <AcademicToolbar>
        <SelectField label="Khối" value={level} onChange={event => { setLevel(event.target.value); setClassId('') }}>
          <option value="">Tất cả</option>{[...new Set(data.classes.map(row => row.level))].map(value => <option key={value}>{value}</option>)}
        </SelectField>
        <SelectField label="Lớp" value={classId} onChange={event => setClassId(event.target.value)}>
          <option value="">Tất cả</option>{data.classes.filter(row => !level || level === row.level).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField>
        {!homeroom && <>
          <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}><SemesterOptions /></SelectField>
          <SelectField label="Môn" value={subjectId} onChange={event => setSubjectId(event.target.value)}>
            <option value="">Tất cả</option>{data.subjects.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </SelectField>
        </>}
        <SelectField label="Trạng thái" value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="">Tất cả</option><option value="assigned">Đã phân công</option><option value="unassigned">Chưa phân công</option>
        </SelectField>
        {!homeroom && <SelectField label="Giáo viên" value={teacherId} onChange={event => setTeacherId(event.target.value)}>
          <option value="">Tất cả</option>{data.teachers.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField>}
      </AcademicToolbar>
      {!homeroom && isClosedTerm(data, term) && <Alert type="info" showIcon title={'Học kỳ ' + term + ' đã chốt. Phân công chỉ để xem.'} />}
      {homeroom ? <AcademicLedger rowKey="id" pagination={false} scroll={{ x: 480 }} dataSource={groups.filter(row => visible(row.homeroom))} columns={[
        { title: 'Lớp', className: styles.recordName, render: (_, row) => <AcademicLink to="classDetail" id={row.id}>{row.name}</AcademicLink> },
        { title: 'Khối', dataIndex: 'level' },
        { title: 'Giáo viên chủ nhiệm', render: (_, row) => cell(row) },
      ]} /> : subjects.length > 0 && groups.length > 0 ? <AcademicGrid label="Ma trận phân công" className={styles.teachingMatrix}
        style={{ '--teaching-subject-count': subjects.length }}>
        <colgroup><col className={styles.teachingClassColumn} /><col span={subjects.length} /></colgroup>
        <thead><tr><th scope="col">Lớp</th>{subjects.map(subject => <th scope="col" key={subject.id}>{subject.name}{!subject.active && ' · Ngừng áp dụng'}</th>)}</tr></thead>
        <tbody>{groups.map(group => <tr key={group.id}>
          <th scope="row"><AcademicLink to="classDetail" id={group.id}>{group.name}</AcademicLink></th>
          {subjects.map(subject => <td key={subject.id}>{visible(currentTeacher(group, subject)) ? cell(group, subject) : '—'}</td>)}
        </tr>)}</tbody>
      </AcademicGrid> : <NoResults>Không có lớp hoặc môn phù hợp</NoResults>}
    </section>
  </>
}

function TeacherForm({ teacher, save }) {
  const [name, setName] = useState(teacher?.name ?? '')
  const [email, setEmail] = useState(teacher?.email ?? '')
  const navigate = useNavigate()
  const [submit, saving] = useSaving(save)
  const { afterSave } = useUnsavedChanges(name !== (teacher?.name ?? '') || email !== (teacher?.email ?? ''), 'Hồ sơ giáo viên có thay đổi chưa lưu. Rời biểu mẫu?')
  return <form className={styles.paperForm} onSubmit={async event => {
    event.preventDefault()
    const id = teacher?.id ?? newId('GV')
    if (await submit(current => {
      if (!name.trim() || !email.trim()) throw new Error('Nhập họ tên và email.')
      if (current.teachers.some(row => row.id !== id && normalize(row.email) === normalize(email))) throw new Error('Email đã tồn tại.')
      const row = { ...teacher, id, name: name.trim(), email: email.trim() }
      return { ...current, teachers: teacher ? current.teachers.map(item => item.id === id ? row : item) : [...current.teachers, row] }
    })) afterSave(() => navigate(devWorkspacePath('ADMIN', 'teachers', { query: { teacherId: id } }), { replace: true }))
  }}>
    <div className={styles.fields}>
      <label className={styles.field}>Họ và tên<Input required maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
      <label className={styles.field}>Email (cá nhân)<Input required type="email" maxLength={150} value={email} onChange={event => setEmail(event.target.value)} /></label>
    </div>
    <div className={styles.actions}><Button htmlType="submit" type="primary" loading={saving}>Lưu hồ sơ</Button>
      <AcademicLink to="teachers" query={teacher ? { teacherId: teacher.id } : undefined}>Hủy</AcademicLink></div>
  </form>
}

export function Faculty({ route, data, save, query, dto, reload }) {
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  if (route === 'teacherAssignments') return <Assignments data={data} save={save} query={query} />
  const id = query.get('teacherId')
  const teacher = find(data.teachers, id)
  const view = query.get('view')
  const teaching = Object.entries(data.assignments).filter(([key, value]) => value && key.endsWith('/' + term))
  const accountEmails = new Map((data.accounts ?? []).filter(account => account.role === 'TEACHER')
    .map(account => [account.profileId, account.email]))
  if (id && !teacher) return <NoResults>Không tìm thấy giáo viên</NoResults>
  if (view === 'new' || view === 'edit' && teacher) return <>
    <Heading title={teacher ? 'Chỉnh sửa hồ sơ giáo viên' : 'Thêm giáo viên'} />
    <TeacherForm teacher={teacher} save={save} />
  </>
  if (teacher) return <>
    <Heading record title={teacher.name} actions={<>
      <AcademicLink primary to="teachers" query={{ teacherId: id, view: 'edit' }}>Chỉnh sửa hồ sơ</AcademicLink>
      <Popconfirm title={isActive(teacher) ? 'Ngừng hoạt động giáo viên này?' : 'Cho giáo viên hoạt động lại?'}
        description={isActive(teacher) ? 'Giáo viên không đăng nhập và không được phân công mới. Các lớp đang phụ trách cần phân công lại cho người khác.' : 'Giáo viên đăng nhập và được phân công trở lại.'}
        onConfirm={() => save(current => ({ ...current,
          teachers: current.teachers.map(row => row.id === id ? { ...row, active: !isActive(row) } : row) }))}>
        <Button danger={isActive(teacher)}>{isActive(teacher) ? 'Ngừng hoạt động' : 'Hoạt động lại'}</Button>
      </Popconfirm></>}>
      <p>{teacher.id} · {isActive(teacher) ? 'Đang hoạt động' : 'Ngừng hoạt động'}</p>
      <p>Email (cá nhân): {teacher.email}</p>
      {dto && <p>Email tài khoản: {accountEmails.get(id) || 'Chưa cấp tài khoản'}</p>}
    </Heading>
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<AcademicLink to="teacherAssignments" query={{ view: 'homeroom' }}>Phân công chủ nhiệm</AcademicLink>}><h2>Lớp chủ nhiệm</h2></AcademicToolbar>
      <ul className={styles.bareList}>{data.classes.filter(row => row.homeroom === id).map(row => <li key={row.id}><AcademicLink to="classDetail" id={row.id}>{row.name}</AcademicLink></li>)}</ul>
      {!data.classes.some(row => row.homeroom === id) && <p className={styles.muted}>Chưa phân công chủ nhiệm.</p>}
    </section>
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<AcademicLink to="teacherAssignments" query={{ teacherId: id, semester: term }}>Phân công giảng dạy</AcademicLink>}>
        <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}><SemesterOptions /></SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="key" pagination={false} dataSource={teaching.filter(([, value]) => value === id).map(([key]) => {
        const [classId, subjectId] = key.split('/')
        return { key, classId, subjectId }
      })} columns={[
        { title: 'Lớp', render: (_, row) => <AcademicLink to="classDetail" id={row.classId}>{find(data.classes, row.classId)?.name ?? row.classId}</AcademicLink> },
        { title: 'Môn', render: (_, row) => find(data.subjects, row.subjectId)?.name ?? row.subjectId },
        { title: 'Bảng điểm', render: (_, row) => <AcademicLink to="gradeEntry" query={{ classId: row.classId, subjectId: row.subjectId, semester: term }}>Mở bảng điểm</AcademicLink> },
      ]} />
    </section>
    {dto && <TeacherPermissions teacher={teacher} data={data} dto={dto} reload={reload} term={term} />}
    <AcademicLink to="teachers">Về hồ sơ giáo viên</AcademicLink>
  </>
  const roster = data.teachers.filter(row => normalize([row.name, row.id, row.email, accountEmails.get(row.id)].join(' '))
    .includes(normalize(search)))
  return <>
    <Heading title="Hồ sơ giáo viên" actions={<AcademicLink primary to="teachers" query={{ view: 'new' }}>Thêm giáo viên</AcademicLink>} />
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<span>{roster.length} giáo viên</span>}>
        <SearchField label="Tìm giáo viên" placeholder="Tên, mã hoặc email" value={search} onChange={event => setSearch(event.target.value)} />
        <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}><SemesterOptions /></SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" scroll={{ x: dto ? 1170 : 680 }} dataSource={roster}
        emptyText={data.teachers.length ? 'Không tìm thấy giáo viên phù hợp với bộ lọc' : 'Chưa có hồ sơ giáo viên'}
        pagination={{ pageSize: 10, hideOnSinglePage: true }} columns={[
        { title: 'STT', width: 55, render: (_, row, i) => i + 1, align: 'right' },
        { title: 'Mã giáo viên', dataIndex: 'id', width: 100, className: styles.identifier },
        { title: 'Họ và tên', className: styles.recordName, sorter: (a, b) => a.name.localeCompare(b.name, 'vi'), render: (_, row) => <AcademicLink to="teachers" query={{ teacherId: row.id, semester: term }}>{row.name}</AcademicLink> },
        ...(dto ? [{ title: 'Email tài khoản', render: (_, row) => accountEmails.get(row.id) || 'Chưa cấp tài khoản' }] : []),
        { title: 'Email (cá nhân)', dataIndex: 'email' },
        { title: 'Trạng thái', render: (_, row) => isActive(row) ? 'Đang hoạt động' : 'Ngừng hoạt động' },
        { title: 'Lớp chủ nhiệm', render: (_, row) => data.classes.find(group => group.homeroom === row.id)?.name ?? '—' },
        { title: 'Phân công giảng dạy', align: 'right', render: (_, row) => teaching.filter(([, value]) => value === row.id).length },
        ...(dto ? [{ title: 'Quyền bổ sung', align: 'right', render: (_, row) => data.permissions.filter(item => item.teacherId === row.id && item.term === term).length }] : []),
      ]} />
    </section>
  </>
}
