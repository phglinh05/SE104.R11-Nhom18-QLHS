import { useRef, useState } from 'react'
import { Alert, Button, Modal } from 'antd'
import { apiMessage } from '../../../api/http.js'
import { AcademicLedger, SelectField } from './academicUi.jsx'
import { admitStudent, admissionHeaders, parseAdmissionRows } from './studentAdmissionData.js'
import styles from './Students.module.css'

async function download(rows, filename) {
  const { default: writeExcel } = await import('write-excel-file/browser')
  await writeExcel(rows).toFile(filename)
}

export function AdmissionYear({ years, value, onChange, disabled }) {
  return <SelectField label="Năm vào trường" value={String(value)} disabled={disabled}
    onChange={event => onChange(Number(event.target.value))}>
    {years.map(year => <option key={year.id} value={year.startYear}>{year.startYear}</option>)}
  </SelectField>
}

export function AdmissionCredentials({ rows }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const accounts = rows.filter(row => row.account)
  if (!accounts.length) return null
  async function exportAccounts() {
    setSaving(true)
    setError('')
    try {
      await download([['Mã học sinh', 'Họ và tên', 'Tên đăng nhập', 'Email tài khoản', 'Mật khẩu tạm'],
        ...accounts.map(({ MaHocSinh, HoTen, account }) =>
          [MaHocSinh, HoTen, account.username, account.email, account.temporaryPassword])], 'tai-khoan-hoc-sinh.xlsx')
    } catch {
      setError('Không xuất được danh sách tài khoản.')
    } finally {
      setSaving(false)
    }
  }
  return <>
    {accounts.length === 1 && <dl>
      <dt>Tên đăng nhập</dt><dd>{accounts[0].account.username}</dd>
      <dt>Email tài khoản</dt><dd>{accounts[0].account.email}</dd>
      <dt>Mật khẩu tạm</dt><dd>{accounts[0].account.temporaryPassword}</dd>
    </dl>}
    <Button onClick={exportAccounts} loading={saving}>Tải thông tin đăng nhập</Button>
    {error && <p role="alert">{error}</p>}
  </>
}

export function StudentAdmissionImport({ data, dto, reload, onClose }) {
  const [year, setYear] = useState(dto.year.startYear)
  const [rows, setRows] = useState([])
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')
  const fileInput = useRef(null)
  const ready = rows.filter(row => !row.issue).length

  async function read(event) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    setFileName(file.name)
    setBusy(true)
    setError('')
    setRows([])
    setResults(null)
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > 2 * 1024 * 1024) throw new Error('Chọn tệp .xlsx tối đa 2 MB.')
      const { readSheet } = await import('read-excel-file/browser')
      setRows(parseAdmissionRows(await readSheet(file, 1), data))
    } catch (issue) {
      setError(issue.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit() {
    setBusy(true)
    const completed = []
    try {
      for (const row of rows) {
        if (row.issue) completed.push(row)
        else {
          try {
            completed.push({ ...row, admitted: await admitStudent(row.profile, year) })
          } catch (issue) {
            completed.push({ ...row, issue: apiMessage(issue) })
          }
        }
      }
      setResults(completed)
      await reload()
    } finally {
      setBusy(false)
    }
  }

  return <Modal open title="Tiếp nhận học sinh từ Excel" width={840} onCancel={onClose} closable={!busy}
    keyboard={!busy} mask={{ closable: !busy }} footer={[
      <Button key="close" onClick={onClose} disabled={busy}>Đóng</Button>,
      <Button key="save" type="primary" loading={busy} disabled={!ready || Boolean(results)} onClick={submit}>
        Tiếp nhận {ready || ''} học sinh
      </Button>,
    ]}>
    <p>Tải mẫu Excel, điền danh sách từ dòng 2 và giữ nguyên tên cột ở dòng đầu.</p>
    <p><strong>Bắt buộc:</strong> Họ và tên, Ngày sinh, Giới tính, Địa chỉ. Email (cá nhân) có thể bỏ trống.</p>
    <p>Nhập ngày sinh theo dạng DD/MM/YYYY, giới tính là Nam hoặc Nữ. Chọn năm vào trường cho cả danh sách tại đây.</p>
    <div className={styles.importControls}>
      <AdmissionYear years={dto.years} value={year} onChange={setYear} disabled={busy || Boolean(results)} />
      <Button onClick={() => download([Object.values(admissionHeaders)], 'mau-tiep-nhan-hoc-sinh.xlsx')
        .catch(() => setError('Không tải được mẫu tiếp nhận.'))}>Tải mẫu Excel</Button>
      <input ref={fileInput} type="file" accept=".xlsx" hidden onChange={read} />
      <Button type="primary" disabled={busy || Boolean(results)} onClick={() => fileInput.current?.click()}>Chọn tệp Excel</Button>
      <span className={styles.importFileName} role="status">{fileName || 'Chưa chọn tệp'}</span>
    </div>
    {error && <Alert type="error" showIcon title={error} />}
    {rows.length > 0 && <AcademicLedger rowKey="line" dataSource={results ?? rows} pagination={{ pageSize: 8 }}
      columns={[
        { title: 'Dòng', dataIndex: 'line' },
        { title: 'Họ và tên', render: (_, row) => row.profile.name },
        { title: 'Ngày sinh', render: (_, row) => row.profile.birth },
        { title: 'Kết quả', render: (_, row) => row.issue || (row.admitted ? 'Đã tiếp nhận' : 'Sẵn sàng') },
      ]} />}
    {results && <AdmissionCredentials rows={results.flatMap(row => row.admitted ? [row.admitted] : [])} />}
  </Modal>
}
