import { useState } from 'react'
import { Alert, Button } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import { devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import { createReportDocument } from '../dashboard/adminReportPdf.js'
import { reportPdfFilename } from '../../reports/adminReportFilename.js'
import { missingReportScores, reportColumns, reportTableRows, reportTitle } from '../../reports/reportPresentation.js'
import { AcademicDocument, AcademicLedger, AcademicLink, AcademicToolbar, Heading, NoResults, PrintButton, SelectField, SemesterOptions } from './academicUi.jsx'
import { find, gradeLevels, newId, reportDraft } from './academicData.js'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './Academics.module.css'

const formatDate = date => new Date(date).toLocaleString('vi-VN')

function ReportDownload({ report, reports }) {
  const [exportState, setExportState] = useState('')
  async function download() {
    setExportState('loading')
    try {
      const { pdf } = await createReportDocument(report)
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      link.download = reportPdfFilename({ ...report, semester: report.term }, reports.map(row => ({ ...row, semester: row.term })))
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportState('')
    } catch {
      setExportState('error')
    }
  }
  return <>
    <Button type="link" loading={exportState === 'loading'} onClick={download}>Tải PDF</Button>
    {exportState === 'error' && <Alert title="Không thể tạo PDF. Thử lại." type="error" />}
  </>
}

function DocumentPreview({ report, reports }) {
  const missing = missingReportScores(report)
  return <>
    <AcademicToolbar actions={<><PrintButton>In báo cáo</PrintButton><ReportDownload report={report} reports={reports} /></>} />
    <div className={styles.printReport}>
    <AcademicDocument title={reportTitle(report)} meta={[
      'Học kỳ ' + report.term,
      report.subjectName,
      report.level ? 'Khối ' + report.level : 'Toàn trường',
      formatDate(report.createdAt),
    ].filter(Boolean).join(' · ')}>
      <div className={styles.tableScroll}>
        <table className={styles.documentTable}>
          <thead><tr>{reportColumns.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{reportTableRows(report).map(([index, name, ...values]) => <tr key={index}>
            <td>{index}</td><th scope="row">{name}</th>{values.map((value, col) => <td key={col}>{value}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <p>Tỷ lệ đạt tính trên sĩ số của từng lớp.</p>
      {missing > 0 && <p role="status">{missing} lượt học sinh chưa đủ điểm trong phạm vi báo cáo.</p>}
    </AcademicDocument>
    </div>
  </>
}

function ReportBuilder({ type, query, data, save }) {
  const [term, setTerm] = useState(query.get('semester') === '2' ? '2' : '1')
  const [subjectId, setSubjectId] = useState(data.subjects.find(row => row.active && row.id === query.get('subjectId'))?.id ??
    data.subjects.find(row => row.active)?.id ?? '')
  const [level, setLevel] = useState(query.get('gradeLevel') ?? '')
  const [draft, setDraft] = useState(null)
  const [submit, saving] = useSaving(save)
  const navigate = useNavigate()
  const { confirmLeave, afterSave } = useUnsavedChanges(Boolean(draft), 'Báo cáo xem trước chưa được lưu. Rời màn hình?')
  function changeContext(event, setValue) {
    const { value } = event.target
    confirmLeave(() => { setDraft(null); setValue(value) })
  }
  return <>
    <Heading title={reportTitle({ type })} actions={<AcademicLink to="reports">Lịch sử báo cáo</AcademicLink>} />
    <div className={styles.reportBuilder}>
      <form className={styles.paperForm} onSubmit={event => {
        event.preventDefault()
        setDraft({ ...reportDraft(data, { type, term, subjectId: type === 'subject' ? subjectId : undefined, level }), createdAt: new Date().toISOString() })
      }}>
        <h2>Điều kiện lập</h2>
        <SelectField label="Học kỳ" value={term} onChange={event => changeContext(event, setTerm)}><SemesterOptions /></SelectField>
        {type === 'subject' && <SelectField label="Môn học" value={subjectId} onChange={event => changeContext(event, setSubjectId)}>{data.subjects.filter(row => row.active).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</SelectField>}
        <SelectField label="Khối" value={level} onChange={event => changeContext(event, setLevel)}><option value="">Toàn trường</option>{gradeLevels.map(value => <option key={value}>{value}</option>)}</SelectField>
        <Button htmlType="submit" disabled={type === 'subject' && !subjectId}>Xem trước</Button>
        <Button type="primary" loading={saving} disabled={!draft} onClick={async () => {
          const id = newId('BC')
          if (await submit(current => ({ ...current, reports: [{ ...draft, id }, ...current.reports] }))) {
            afterSave(() => navigate(devWorkspacePath('ADMIN', 'reportDetail', { params: { id } })))
          }
        }}>Lưu báo cáo mới</Button>
      </form>
      <section className={styles.previewPane}>{draft ? <DocumentPreview report={draft} reports={data.reports} /> : <NoResults>Chọn điều kiện và xem trước báo cáo</NoResults>}</section>
    </div>
  </>
}

export function Reports({ route, data, save, query }) {
  const { id } = useParams()
  const [type, setType] = useState('')
  const [subject, setSubject] = useState('')
  const [term, setTerm] = useState('')
  const [date, setDate] = useState('')
  if (route === 'subjectReport' || route === 'semesterReport') {
    return <ReportBuilder type={route === 'subjectReport' ? 'subject' : 'semester'} data={data} save={save} query={query} />
  }
  if (route === 'reportDetail') {
    const report = find(data.reports, id)
    return <>
      <Heading title={report?.id ?? 'Không tìm thấy báo cáo'} actions={<AcademicLink to="reports">Lịch sử báo cáo</AcademicLink>} />
      {report ? <DocumentPreview report={report} reports={data.reports} /> : <NoResults>Bản lưu không có trong trình duyệt này</NoResults>}
    </>
  }
  const subjects = [...new Set(data.reports.map(report => report.subjectName).filter(Boolean))]
  const rows = data.reports.filter(report => (!type || report.type === type) && (!term || report.term === term) &&
    (!subject || report.subjectName === subject) && (!date || report.createdAt.slice(0, 10) === date))
  return <>
    <Heading title="Lịch sử báo cáo" actions={<><AcademicLink to="subjectReport">+ Tổng kết môn</AcademicLink><AcademicLink primary to="semesterReport">+ Tổng kết học kỳ</AcademicLink></>} />
    <section className={styles.dataSurface}>
      <AcademicToolbar>
        <SelectField label="Loại báo cáo" value={type} onChange={event => { setType(event.target.value); setSubject('') }}>
          <option value="">Tất cả</option><option value="subject">Tổng kết môn</option><option value="semester">Tổng kết học kỳ</option>
        </SelectField>
        <SelectField label="Môn học" value={subject} disabled={type === 'semester'} onChange={event => setSubject(event.target.value)}>
          <option value="">Tất cả</option>{subjects.map(name => <option key={name}>{name}</option>)}
        </SelectField>
        <SelectField label="Học kỳ" value={term} onChange={event => setTerm(event.target.value)}>
          <SemesterOptions all />
        </SelectField>
        <label className={styles.field}>Ngày lập<input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={rows} emptyText={data.reports.length ? 'Không tìm thấy báo cáo phù hợp với bộ lọc' : 'Chưa có báo cáo được lưu'}
        pagination={{ pageSize: 10, hideOnSinglePage: true }} scroll={{ x: 840 }} columns={[
        { title: 'Mã báo cáo', dataIndex: 'id', className: styles.identifier },
        { title: 'Tên báo cáo', className: styles.recordName, render: (_, row) => <AcademicLink to="reportDetail" id={row.id}>{reportTitle(row)}</AcademicLink> },
        { title: 'Môn / phạm vi', render: (_, row) => row.subjectName ?? (row.level ? 'Khối ' + row.level : 'Toàn trường') },
        { title: 'Học kỳ', dataIndex: 'term' },
        { title: 'Thời điểm lập', sorter: (a, b) => a.createdAt.localeCompare(b.createdAt), render: (_, row) => formatDate(row.createdAt) },
        { title: 'Thao tác', render: (_, row) => <div className={styles.actions}><AcademicLink to="reportDetail" id={row.id}>Xem / In</AcademicLink>
          <ReportDownload report={row} reports={data.reports} /></div> },
      ]} />
    </section>
  </>
}
