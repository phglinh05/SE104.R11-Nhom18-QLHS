import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { Alert } from 'antd'
import { EmptyState, ErrorState } from '../../components/common'
import { devWorkspacePath } from '../../routes/workspaceRoutes.js'
import { AcademicLedger, AcademicToolbar, Heading, SemesterField } from '../admin/academics/academicUi.jsx'
import { displayScore } from '../admin/academics/academicData.js'
import styles from '../admin/academics/Academics.module.css'
import recordStyles from '../admin/academics/Students.module.css'
import navigationStyles from '../../styles/navigation.module.css'
import { useApiToken } from '../../api/useApiToken.js'
import { allowsStudentQuery, studentView } from './studentData.js'
import { useServerStudentView } from './serverStudentData.js'
import studentStyles from './StudentWorkspace.module.css'

const statusLabels = { pass: 'Đạt', fail: 'Chưa đạt', missing: 'Chưa đủ điểm' }
const pagination = { pageSize: 10, hideOnSinglePage: true }
const currentClass = group => group?.name ?? 'Chưa xếp lớp'
const semesterStatus = view => !view.results.length ? 'Chưa có môn áp dụng' :
  view.semester.average == null ? statusLabels.missing : view.semester.pass ? statusLabels.pass : statusLabels.fail

function StudentLink({ to, term, children }) {
  return <Link className={navigationStyles.item} to={devWorkspacePath('STUDENT', to, { query: { semester: term } })}>{children}</Link>
}

function TermField({ term, onChange }) {
  return <SemesterField value={term} onChange={event => onChange(event.target.value)} />
}

function Information({ title, fields }) {
  return <section className={recordStyles.section}>
    <h2>{title}</h2>
    <dl className={recordStyles.definition}>
      {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value === '' ? '—' : value ?? '—'}</dd></div>)}
    </dl>
  </section>
}

function Dossier({ children }) {
  return <div className={recordStyles.studentPage}><div className={recordStyles.dossier}>{children}</div></div>
}

function SemesterSummary({ view, term }) {
  const { counts, results, semester } = view
  const summary = [
    ['Trung bình học kỳ', displayScore(semester.average)],
    ['Môn áp dụng', results.length], ['Môn đủ điểm', counts.pass + counts.fail],
    ['Môn chưa đủ điểm', counts.missing], ['Môn đạt', counts.pass], ['Môn chưa đạt', counts.fail],
  ]
  return <section className={styles.dataSurface} aria-label="Tổng quan học tập">
    <AcademicToolbar actions={<span>Kết quả học kỳ: <strong>{semesterStatus(view)}</strong></span>}>
      <h2>Kết quả học kỳ {term}{view.closed && ' · Đã chốt'}</h2>
    </AcademicToolbar>
    <dl className={studentStyles.metrics}>{summary.map(([label, value]) =>
      <div key={label} className={studentStyles.metric}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </section>
}

const scoreColumns = [['Điểm 15 phút', 'shortScore'], ['Điểm 1 tiết', 'periodScore'], ['Trung bình môn', 'average']]

function ResultsLedger({ view, heading }) {
  return <section className={styles.dataSurface} aria-label={heading}>
    <AcademicToolbar><h2>{heading}</h2></AcademicToolbar>
    {view.results.length ? <AcademicLedger rowKey="id" dataSource={view.results} pagination={pagination} scroll={{ x: 620 }} columns={[
      { title: 'Môn học', dataIndex: 'name', className: styles.recordName },
      ...scoreColumns.map(([title, key]) => ({ title, align: 'right', render: (_, row) => displayScore(row[key]) })),
      { title: 'Kết quả', render: (_, row) => <span className={studentStyles[row.status]}>{statusLabels[row.status]}</span> },
    ]} /> : <EmptyState title="Chưa có môn học đang áp dụng" />}
  </section>
}

function Home({ view, term, onChange }) {
  const { student, group } = view
  return <>
    <Heading title="Trang chủ" actions={<TermField term={term} onChange={onChange} />} />
    <Dossier><Information title={student.name} fields={[
      ['Mã học sinh', student.id], ['Lớp hiện tại', currentClass(group)],
      ['Giáo viên chủ nhiệm', group?.homeroom ?? 'Chưa phân công'],
    ]} /></Dossier>
    <SemesterSummary view={view} term={term} />
    <ResultsLedger view={view} heading="Tiến độ theo môn" />
    <nav className={styles.actions} aria-label="Liên kết học vụ">
      <StudentLink to="grades" term={term}>Xem kết quả học tập</StudentLink>
      <StudentLink to="class" term={term}>Lớp của tôi</StudentLink>
      <StudentLink to="profile" term={term}>Hồ sơ cá nhân</StudentLink>
    </nav>
  </>
}

function Grades({ view, term }) {
  return <>
    <Heading title="Kết quả học tập" />
    <AcademicToolbar>
      {view.termProgress.map(item => <Link className={navigationStyles.item} key={item.term}
        aria-current={item.term === term ? 'true' : undefined}
        to={devWorkspacePath('STUDENT', 'grades', { query: { semester: item.term } })}>
        Học kỳ {item.term === '1' ? 'I' : 'II'} · {!item.total ? 'Chưa có môn' : item.entered ? `${item.complete}/${item.total} môn đủ điểm` : 'Chưa có điểm'}
      </Link>)}
    </AcademicToolbar>
    <SemesterSummary view={view} term={term} />
    <ResultsLedger view={view} heading="Bảng điểm theo môn" />
  </>
}

function ClassInformation({ view, term, onChange }) {
  const teaching = view.results.map(subject => ({
    id: subject.id, subject: subject.name, teacher: view.teaching.find(row => row.id === subject.id)?.teacher ?? 'Chưa phân công',
  }))
  return <>
    <Heading title="Lớp của tôi" actions={view.group && <TermField term={term} onChange={onChange} />} />
    {view.group ? <>
      <Dossier><Information title="Thông tin lớp" fields={[
        ['Lớp', view.group.name], ['Khối', view.group.level], ['Sĩ số', view.group.size],
        ['Giáo viên chủ nhiệm', view.group.homeroom ?? 'Chưa phân công'],
      ]} /></Dossier>
      <section className={styles.dataSurface}>
        <AcademicToolbar><h2>Giáo viên bộ môn · Học kỳ {term}</h2></AcademicToolbar>
        {teaching.length ? <AcademicLedger rowKey="id" dataSource={teaching} pagination={pagination} scroll={{ x: 360 }} columns={[
          { title: 'Môn học', dataIndex: 'subject' }, { title: 'Giáo viên', dataIndex: 'teacher' },
          { title: 'Học kỳ', render: () => term },
        ]} /> : <EmptyState title="Chưa có môn học đang áp dụng" />}
      </section>
    </> : <EmptyState title="Bạn chưa được xếp lớp" />}
  </>
}

function Profile({ view, term }) {
  const { student, group, account } = view
  return <>
    <Heading title="Hồ sơ cá nhân" record />
    <Dossier><Information title="Thông tin cá nhân" fields={[
      ['Mã học sinh', student.id], ['Họ và tên', student.name], ['Ngày sinh', student.birth?.split('-').reverse().join('/')],
      ['Giới tính', student.gender], ['Email liên hệ', student.email], ['Địa chỉ', student.address],
    ]} />
    <Information title="Thông tin học vụ" fields={[
      ['Lớp hiện tại', group ? <StudentLink key="class" to="class" term={term}>{group.name}</StudentLink> : currentClass(group)],
      ['Khối', group?.level], ['Giáo viên chủ nhiệm', group ? group.homeroom ?? 'Chưa phân công' : undefined],
    ]} />
    <Information title="Thông tin tài khoản" fields={account ? [
      ['Tên đăng nhập', account.username], ['Email tài khoản', account.email],
      ['Vai trò', 'Học sinh'], ['Trạng thái', 'Đang hoạt động'],
    ] : [['Liên kết', 'Chưa liên kết tài khoản']]} /></Dossier>
  </>
}

const screens = { dashboard: Home, grades: Grades, class: ClassInformation, profile: Profile }

// Có token đăng nhập thì đọc dữ liệu thật từ máy chủ, chưa có thì dùng dữ liệu demo trong trình duyệt.
export default function StudentWorkspace({ route }) {
  const { data, profile, loadError, refresh } = useOutletContext()
  const { search } = useLocation()
  const navigate = useNavigate()
  const token = useApiToken()
  const query = new URLSearchParams(search)
  const requested = ['1', '2'].includes(query.get('semester')) ? query.get('semester') : null
  const remote = useServerStudentView(Boolean(token), requested)
  const term = token ? remote.view?.term ?? requested ?? '1' : requested ?? '1'
  const view = token ? remote.view : profile ? studentView(data, profile.id, term) : null
  const Screen = screens[route.key]
  const failed = token ? remote.status === 'error' : loadError
  return <div className={styles.workspace}>
    {failed ? <ErrorState title="Không đọc được dữ liệu học vụ" description={token ? remote.error : undefined}
      onRetry={token ? remote.reload : refresh} /> :
      token && remote.status === 'loading' ? <><Heading title={route.title} />
        <Alert type="info" showIcon title="Đang tải dữ liệu…" /></> :
      !view ? <><Heading title={route.title} /><EmptyState title="Hồ sơ học sinh không còn khả dụng" /></> :
        !allowsStudentQuery(query, view) ? <><Heading title={route.title} />
          <Alert type="warning" title="Bạn chỉ có thể xem thông tin của mình và lớp hiện tại." /></> :
          <Screen view={view} term={term} onChange={semester =>
            navigate(devWorkspacePath('STUDENT', route.key, { query: { semester } }), { replace: true })} />}
  </div>
}
