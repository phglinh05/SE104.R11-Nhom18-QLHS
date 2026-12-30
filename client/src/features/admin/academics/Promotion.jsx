import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Checkbox, Input, Popconfirm } from 'antd'
import { apiMessage, http } from '../../../api/http.js'
import { AcademicLedger, AcademicLink, AcademicToolbar, Heading, SelectField } from './academicUi.jsx'
import { displayScore } from './academicData.js'
import { classesFor, defaultYearDates, outcomeLabels, suggestPlacements } from './promotionData.js'
import { feId } from './serverAcademicData.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './Academics.module.css'

const yearName = startYear => startYear + '–' + (startYear + 1)
const dateFields = [['start', 'Bắt đầu học kỳ I'], ['firstEnd', 'Kết thúc học kỳ I'], ['secondStart', 'Bắt đầu học kỳ II'], ['end', 'Kết thúc học kỳ II']]

function NewYear({ startYear, busy, onCreate }) {
  const [dates, setDates] = useState(() => defaultYearDates(startYear))
  const [copyClasses, setCopyClasses] = useState(true)
  const ordered = dates.start < dates.firstEnd && dates.firstEnd < dates.secondStart && dates.secondStart < dates.end
  return <section className={styles.paperForm} aria-label="Tạo năm học mới">
    <h2>Tạo năm học {yearName(startYear)}</h2>
    <p>Năm học mới gồm 2 học kỳ và các môn đang áp dụng. Tạo xong mới phân lớp cho học sinh được.</p>
    <div className={styles.fields}>
      {dateFields.map(([key, label]) => <label className={styles.field} key={key}>{label}
        <Input type="date" value={dates[key]} onChange={event => setDates({ ...dates, [key]: event.target.value })} /></label>)}
    </div>
    <Checkbox checked={copyClasses} onChange={event => setCopyClasses(event.target.checked)}>Tạo sẵn các lớp giống năm học hiện tại (chưa có học sinh)</Checkbox>
    {!ordered && <Alert type="error" title="Các mốc thời gian phải theo đúng thứ tự." />}
    <div className={styles.actions}>
      <Popconfirm title={'Tạo năm học ' + yearName(startYear) + '?'} description="Kiểm tra kỹ các mốc thời gian, năm học đã tạo không sửa lại được trên web."
        okText="Tạo" cancelText="Hủy" onConfirm={() => onCreate({ ...dates, copyClasses })}>
        <Button type="primary" disabled={!ordered} loading={busy}>Tạo năm học</Button>
      </Popconfirm>
    </div>
  </section>
}

function PromotionList({ yearId, onChanged }) {
  const [view, setView] = useState(null)
  const [placements, setPlacements] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [className, setClassName] = useState('')
  const [outcome, setOutcome] = useState('')
  const count = Object.keys(placements).length
  useUnsavedChanges(count > 0, 'Phân lớp năm sau chưa được lưu. Rời màn hình?')

  const load = useCallback(() => http.get('/promotion', { params: { yearId } })
    .then(({ data }) => setView(data), problem => setError(apiMessage(problem))), [yearId])
  useEffect(() => { void load() }, [load])

  async function send(request, done) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await request()
      setPlacements({})
      setNotice(done)
      onChanged()
    } catch (problem) {
      setError(apiMessage(problem))
    }
    await load()
    setBusy(false)
  }

  if (!view) return error ? <Alert type="error" showIcon title={error} action={<Button onClick={() => { setError(''); void load() }}>Thử lại</Button>} />
    : <Alert type="info" showIcon title="Đang tải kết quả năm học…" />

  const nextStart = view.year.startYear + 1
  const classNames = [...new Set(view.students.map(row => row.className))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }))
  const rows = view.students.filter(row => (!className || row.className === className) && (!outcome || row.outcome === outcome))
    .sort((a, b) => a.className.localeCompare(b.className, 'vi', { numeric: true }) || a.id - b.id)
  const chosen = classId => Object.values(placements).filter(value => value === classId).length
  const termCell = number => (_, row) => {
    const term = row.terms.find(item => item.number === number)
    return !term ? '—' : term.average === null ? 'Chưa đủ điểm' : displayScore(term.average) + (term.status === 'passed' ? ' · Đạt' : ' · Chưa đạt')
  }

  function nextClass(row) {
    if (row.nextClassId) return 'Đã xếp ' + (view.classes.find(group => group.id === row.nextClassId)?.name ?? '')
    if (!row.nextLevel || !view.nextYear) return '—'
    return <select aria-label={'Lớp năm sau của ' + row.name} value={placements[row.id] ?? ''} disabled={busy} onChange={event => {
      const next = { ...placements }
      if (event.target.value) next[row.id] = Number(event.target.value)
      else delete next[row.id]
      setPlacements(next)
    }}>
      <option value="">Chọn lớp</option>
      {classesFor(view, row).map(group => {
        const size = group.size + chosen(group.id)
        return <option key={group.id} value={group.id} disabled={size >= view.capacity && placements[row.id] !== group.id}>
          {group.name} ({size}/{view.capacity})</option>
      })}
    </select>
  }

  return <>
    {error && <Alert type="error" showIcon closable title={error} onClose={() => setError('')} />}
    {notice && <Alert type="success" showIcon closable title={notice} onClose={() => setNotice('')} />}
    <Alert type="info" title="Đạt cả học kỳ I và học kỳ II thì được lên lớp. Có học kỳ chưa đạt thì ở lại lớp. Còn thiếu điểm thì chưa xét."
      description="Học sinh vào trường từ học kỳ II được xét theo học kỳ II." />
    {!view.nextYear && <NewYear key={nextStart} startYear={nextStart} busy={busy}
      onCreate={values => void send(() => http.post('/school-years', values), 'Đã tạo năm học ' + yearName(nextStart) + '. Có thể phân lớp cho học sinh.')} />}
    <section className={styles.dataSurface} aria-label="Danh sách xét lên lớp">
      <AcademicToolbar actions={view.nextYear && <>
        <Button disabled={busy} onClick={() => setPlacements(suggestPlacements(view, placements))}>Tự chọn lớp</Button>
        <Button disabled={busy || !count} onClick={() => setPlacements({})}>Bỏ chọn</Button>
        <Button type="primary" disabled={!count} loading={busy} onClick={() => void send(() => http.post('/promotion', {
          placements: Object.entries(placements).map(([studentId, classId]) => ({ studentId: Number(studentId), classId })),
        }), 'Đã phân lớp năm học ' + yearName(nextStart) + ' cho ' + count + ' học sinh.')}>Lưu phân lớp ({count})</Button>
      </>}>
        <SelectField label="Lớp" value={className} onChange={event => setClassName(event.target.value)}>
          <option value="">Tất cả</option>{classNames.map(name => <option key={name}>{name}</option>)}
        </SelectField>
        <SelectField label="Kết quả" value={outcome} onChange={event => setOutcome(event.target.value)}>
          <option value="">Tất cả</option>{Object.entries(outcomeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={rows} scroll={{ x: 860 }} pagination={{ pageSize: 20, hideOnSinglePage: true, showSizeChanger: false }}
        emptyText={view.students.length ? 'Không có học sinh phù hợp với bộ lọc' : 'Năm học này chưa có học sinh được xếp lớp'} columns={[
          { title: 'Mã học sinh', width: 110, render: (_, row) => feId('student', row.id) },
          { title: 'Họ và tên', className: styles.recordName, render: (_, row) => <AcademicLink to="studentDetail" id={feId('student', row.id)}>{row.name}</AcademicLink> },
          { title: 'Lớp', width: 80, dataIndex: 'className' },
          { title: 'TB học kỳ I', render: termCell(1) },
          { title: 'TB học kỳ II', render: termCell(2) },
          { title: 'Kết quả', render: (_, row) => outcomeLabels[row.outcome] },
          { title: 'Lớp năm học ' + yearName(nextStart), render: (_, row) => nextClass(row) },
        ]} />
    </section>
  </>
}

export function Promotion({ year, onChanged }) {
  return <>
    <Heading title={'Xét lên lớp' + (year ? ' · Năm học ' + yearName(year.startYear) : '')} />
    {year ? <PromotionList key={year.id} yearId={year.id} onChanged={onChanged} />
      : <Alert type="info" showIcon title="Đăng nhập máy chủ để xét lên lớp. Dữ liệu demo trong trình duyệt chỉ có một năm học." />}
  </>
}
