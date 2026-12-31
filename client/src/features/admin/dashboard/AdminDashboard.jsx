import { useMemo, useState } from 'react'
import { Alert, Button, message, Tooltip } from 'antd'
import { Link, useNavigate } from 'react-router-dom'
import { DataTable, ErrorState, InstitutionalResourceHub } from '../../../components/common'
import { OutlineIcon } from '../../../components/common/OutlineIcon.jsx'
import { devRoutes, devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import { dashboardData, grades, recentReports, semesterLabel } from './adminDashboardData.js'
import { readAcademicData } from '../academics/academicData.js'
import { useServerAcademicData } from '../academics/useServerAcademicData.js'
import { useApiToken } from '../../../api/useApiToken.js'
import { YearField } from '../academics/YearField.jsx'
import { useAcademicSnapshot } from '../academics/useAcademicSnapshot.js'
import { Heading, SelectField, SemesterField } from '../academics/academicUi.jsx'
import { ReviewDataDialog } from '../../../pages/dev/ReviewDataDialog.jsx'
import { planReviewData } from '../../../pages/dev/reviewData.js'
import { createReportDocument } from './adminReportPdf.js'
import { reportPdfFilename } from '../../reports/adminReportFilename.js'
import ReportPreviewModal from '../../reports/ReportPreviewModal.jsx'
import styles from './AdminDashboard.module.css'

const actionGroups = [
  ['Học sinh', [['Tiếp nhận học sinh', 'studentNew'], ['Hồ sơ học sinh', 'students']]],
  ['Quản lý học vụ', [['Xếp lớp học sinh', 'classAssign'], ['Nhập bảng điểm', 'gradeEntry']]],
  ['Tổng kết', [['Tổng kết môn', 'subjectReport'], ['Tổng kết học kỳ', 'semesterReport']]],
]

const adminPath = (key, query) => devWorkspacePath('ADMIN', key, { query })

const gradeOptions = [
  { value: 'all', label: 'Toàn trường' },
  ...grades.map(grade => ({ value: String(grade), label: `Khối ${grade}` })),
]
const progressKeys = [['complete', 'Đã đủ điểm'], ['partial', 'Chưa đủ điểm'], ['empty', 'Chưa nhập']]
const resultKeys = [['pass', 'Đạt'], ['fail', 'Không đạt'], ['missing', 'Chưa đủ điểm']]
const number = new Intl.NumberFormat('vi-VN')
const percentage = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })
const dateLabel = value => value.split('-').reverse().join('/')
function GradeFilter({ label, value, onChange }) {
  return <SelectField aria-label={label} className={styles.gradeFilter} value={value}
    onChange={event => onChange(event.target.value)}>
    {gradeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
  </SelectField>
}

function StudentDistribution({ distribution }) {
  const step = Math.max(1, Math.ceil(Math.max(...distribution.map(item => item.count)) / 4))
  const max = step * 4
  return (
    <figure className={styles.distribution} aria-label="Số học sinh theo khối, trục dọc bắt đầu từ 0">
      <div className={styles.axis} aria-hidden="true">
        {[4, 3, 2, 1, 0].map(level => <span key={level}>{number.format(level * step)}</span>)}
      </div>
      <div className={styles.plot}>
        <div className={styles.gridLines} aria-hidden="true">
          {[0, 1, 2, 3, 4].map(line => <span key={line} />)}
        </div>
        {distribution.map(({ grade, count }) => (
          <Link className={`${styles.column} ${styles.chartLink}`} to={adminPath('students', { gradeLevel: grade })} key={grade}>
            <div className={styles.columnTrack}>
              <span style={{ height: `${count / max * 100}%` }}>
                <strong>{number.format(count)}</strong>
              </span>
            </div>
            <span>Khối {grade}</span>
          </Link>
        ))}
      </div>
    </figure>
  )
}

function Legend({ keys }) {
  return (
    <ul className={styles.legend}>
      {keys.map(([key, label]) => <li key={key}><i className={styles[key]} />{label}</li>)}
    </ul>
  )
}

function StackedBar({ data, keys }) {
  const total = keys.reduce((sum, [key]) => sum + data[key], 0)
  return (
    <div className={styles.bar} role="img" aria-label={keys.map(([key, label]) => `${label}: ${data[key]}`).join(', ')}>
      {keys.map(([key, label]) => data[key] > 0 && (
        <Tooltip key={key} title={`${label}: ${number.format(data[key])}`}>
          <span className={styles[key]} style={{ flexBasis: `${data[key] / total * 100}%` }} />
        </Tooltip>
      ))}
    </div>
  )
}

// Đã đăng nhập máy chủ thì số liệu lấy từ MySQL; chưa đăng nhập thì dùng dữ liệu demo trong trình duyệt.
export default function AdminDashboard() {
  const token = useApiToken()
  const remote = useServerAcademicData(Boolean(token))
  const [{ data, loadError }, setSnapshot] = useAcademicSnapshot()
  if (token) {
    if (remote.data) return <DashboardView data={remote.data} yearField={<YearField remote={remote} />} />
    if (remote.status === 'loading') return <><Heading title="Tổng quan" /><Alert type="info" showIcon title="Đang tải dữ liệu từ máy chủ…" /></>
    return <><Heading title="Tổng quan" /><ErrorState title={remote.error ?? 'Không tải được dữ liệu từ máy chủ.'} onRetry={() => void remote.reload()} /></>
  }
  if (loadError) return <><Heading title="Tổng quan" />
    <ErrorState title="Không đọc được dữ liệu học vụ" onRetry={() => setSnapshot(readAcademicData())} /></>
  return <DashboardView data={data} demo />
}

function DashboardView({ data, yearField, demo = false }) {
  const navigate = useNavigate()
  const [semester, setSemester] = useState(1)
  const [progressGrade, setProgressGrade] = useState('all')
  const [termGrade, setTermGrade] = useState('all')
  const [subjectGrade, setSubjectGrade] = useState('all')
  const [reportPreview, setReportPreview] = useState(null)
  const [reviewPlan, setReviewPlan] = useState(null)
  const [exporting, setExporting] = useState(null)
  const [messageApi, messageContext] = message.useMessage()

  const scopes = useMemo(() => new Map(gradeOptions.map(({ value }) =>
    [value, dashboardData(data, semester, value)])), [data, semester])
  const overview = scopes.get('all')
  const progress = (scopes.get(progressGrade) ?? overview).subjectResults
  const term = (scopes.get(termGrade) ?? overview).term
  const subjectResults = (scopes.get(subjectGrade) ?? overview).subjectResults
  const reports = recentReports(data, semester)
  const pending = [
    ['Học sinh chưa xếp lớp', overview.unassigned, adminPath('classAssign')],
    ['Lớp chưa có giáo viên chủ nhiệm', overview.pending.homeroom, adminPath('classes', { homeroomStatus: 'unassigned' })],
    ['Lớp – môn chưa có giáo viên phụ trách', overview.pending.teaching, adminPath('teacherAssignments', { status: 'unassigned' })],
    ['Bảng điểm chưa hoàn thiện', overview.pending.grades, adminPath('grades', { status: 'incomplete', semester })],
  ]
  const kpis = [['Học sinh', 'students'], ['Giáo viên', 'teachers'], ['Lớp học', 'classes'], ['Môn học', 'subjects']]

  async function exportReport(report) {
    setExporting(report.key)
    try {
      const { pdf } = await createReportDocument(report)
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      link.download = reportPdfFilename(report, reports)
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30_000)
    } catch {
      messageApi.error('Không thể xuất PDF.')
    } finally {
      setExporting(null)
    }
  }

  const columns = [
    { title: 'Tên báo cáo', render: (_, report) => <Link to={devWorkspacePath('ADMIN', 'reportDetail', { params: { id: report.id } })}>{report.name}</Link> },
    { title: 'Học kỳ', dataIndex: 'semester', render: semesterLabel },
    { title: 'Ngày lập', dataIndex: 'date', render: dateLabel },
    {
      title: 'Thao tác', key: 'actions',
      render: (_, report) => (
        <div className={styles.reportActions}>
          <Button type="link" onClick={() => setReportPreview(report)}>Xem báo cáo</Button>
          <Button type="link" loading={exporting === report.key} disabled={exporting !== null && exporting !== report.key}
            onClick={() => exportReport(report)}>Xuất PDF</Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className={styles.heading}>
        <h1>Tổng quan nhà trường</h1>
        {yearField}
        <SemesterField value={String(semester)} onChange={event => setSemester(Number(event.target.value))} />
      </div>

      <div className={styles.kpis} aria-label="Chỉ số toàn trường">
        {kpis.map(([label, key]) => (
          <Link className={styles.kpi} key={key} to={adminPath(key)}>
            <span>{label}</span>
            <strong>{number.format(overview.totals[key])}</strong>
            <OutlineIcon className={styles.arrow} path="M6 18 18 6M8 6h10v10" />
          </Link>
        ))}
      </div>

      <div className={styles.overviewGrid}>
        <section className={styles.panel}>
          <div className={styles.sectionHeading}>
            <h2>Tổng quan học sinh</h2>
            <Button type="link" onClick={() => navigate(adminPath('students'))}>Xem học sinh <span aria-hidden="true">→</span></Button>
          </div>
          <div className={styles.figures}>
            <span>Đã xếp lớp <strong>{number.format(overview.assigned)}</strong></span>
            <span>Chưa xếp lớp <strong>{number.format(overview.unassigned)}</strong></span>
          </div>
          <StudentDistribution distribution={overview.distribution} />
        </section>

        <section className={styles.panel}>
          <h2>Công việc cần xử lý</h2>
          <ul className={styles.pending}>
            {pending.map(([label, count, to]) => (
              <li key={label}>
                <Link to={to}>
                  <span>{label}</span><strong>{number.format(count)}</strong><span aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className={styles.panel}>
        <div className={styles.sectionHeading}>
          <h2>Tiến độ nhập điểm theo môn</h2>
          <GradeFilter label="Khối cho tiến độ nhập điểm" value={progressGrade} onChange={setProgressGrade} />
        </div>
        <p className={styles.detail}>Đơn vị: bảng điểm theo lớp, môn và học kỳ.</p>
        <Legend keys={progressKeys} />
        <div className={styles.chartRows}>
          {progress.map(subject => (
            <div className={styles.progressRow} key={subject.id}>
              <Link className={styles.chartLink} to={adminPath('grades', {
                semester, subjectId: subject.id, gradeLevel: progressGrade === 'all' ? undefined : progressGrade,
              })}>{subject.name}</Link>
              <StackedBar data={subject} keys={progressKeys} />
              <span className={styles.numbers}>{subject.complete} / {subject.complete + subject.partial + subject.empty}</span>
            </div>
          ))}
        </div>
      </section>

      <div className={styles.resultsGrid}>
        <section className={styles.panel}>
          <div className={styles.sectionHeading}>
            <h2>Kết quả học kỳ</h2>
            <GradeFilter label="Khối cho kết quả học kỳ" value={termGrade} onChange={setTermGrade} />
          </div>
          <StackedBar data={term} keys={resultKeys} />
          <dl className={styles.resultSummary}>
            {resultKeys.map(([key, label]) => (
              <div key={key}><dt><i className={styles[key]} />{label}</dt><dd>{number.format(term[key])}</dd></div>
            ))}
          </dl>
        </section>

        <section className={styles.panel}>
          <div className={styles.sectionHeading}>
            <h2>Tỷ lệ đạt theo môn học</h2>
            <GradeFilter label="Khối cho tỷ lệ đạt theo môn" value={subjectGrade} onChange={setSubjectGrade} />
          </div>
          <p className={styles.detail}>Tỷ lệ tính trên số học sinh có đủ điểm môn trong khối đã chọn.</p>
          <div className={styles.chartRows}>
            {subjectResults.map(subject => {
              const known = subject.pass + subject.fail
              const rate = known ? subject.pass / known : 0
              return (
                <div className={styles.subjectRow} key={subject.id}>
                  <span>{subject.name}</span>
                  <div className={styles.bar} aria-hidden="true"><span className={styles.complete} style={{ flexBasis: `${rate * 100}%` }} /></div>
                  <span className={styles.numbers}>{known ? percentage.format(rate) : '—'}</span>
                  <small>Đủ điểm {number.format(known)}/{number.format(known + subject.missing)}</small>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <section className={styles.panel}>
        <h2>Báo cáo tổng kết gần đây</h2>
        <DataTable columns={columns} dataSource={reports} rowKey="key" pagination={false} />
      </section>
      <InstitutionalResourceHub groups={[
        ...actionGroups.map(([label, actions]) => ({
          label,
          actions: actions.map(([label, key]) => ({ label, href: adminPath(key, { semester }), internal: true })),
        })),
        ...(import.meta.env.DEV && demo ? [{
          label: 'Xem trước workspace',
          actions: [
            { label: 'Developer Resource Hub', href: devRoutes.root, internal: true },
            { label: 'Chuẩn bị dữ liệu xem thử', onSelect: () => setReviewPlan(planReviewData(data)) },
          ],
        }] : []),
      ]} />
      {import.meta.env.DEV && reviewPlan && <ReviewDataDialog plan={reviewPlan} onClose={() => setReviewPlan(null)}
        onSaved={count => {
          setReviewPlan(null)
          messageApi.success(`Đã bổ sung ${count} mục vào kho học vụ chung.`)
        }} />}

      <ReportPreviewModal createDocument={createReportDocument} report={reportPreview} reports={reports} onClose={() => setReportPreview(null)} />
      {messageContext}
    </>
  )
}
