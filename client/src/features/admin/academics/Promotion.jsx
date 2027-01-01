import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Checkbox, Input, Popconfirm } from 'antd'
import { apiMessage, http } from '../../../api/http.js'
import { AcademicLedger, AcademicLink, AcademicToolbar, Heading, SelectField } from './academicUi.jsx'
import { displayScore } from './academicData.js'
import { awaitingGraduation, classesFor, defaultYearDates, missingIn, outcomeLabels, outcomeText, suggestPlacements } from './promotionData.js'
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
    <Checkbox checked={copyClasses} onChange={event => setCopyClasses(event.target.checked)}>Sao chép tên lớp và khối từ năm học trước</Checkbox>
    <p className={styles.muted}>Nếu năm trước đã chốt, hệ thống tự xếp học sinh đủ điều kiện vào các lớp còn chỗ.</p>
    {!ordered && <Alert type="error" title="Các mốc thời gian phải theo đúng thứ tự." />}
    <div className={styles.actions}>
      <Popconfirm title={'Tạo năm học ' + yearName(startYear) + '?'} description="Kiểm tra kỹ các mốc thời gian, năm học đã tạo không sửa lại được trên web."
        okText="Tạo" cancelText="Hủy" onConfirm={() => onCreate({ ...dates, copyClasses })}>
        <Button type="primary" disabled={!ordered} loading={busy}>Tạo năm học</Button>
      </Popconfirm>
    </div>
  </section>
}

// Chốt học kỳ: khóa điểm và giữ điểm đạt đang áp dụng. Chốt lần lượt học kỳ I rồi học kỳ II, mở lại theo thứ tự ngược.
function TermClosing({ view, busy, onSend }) {
  const name = number => 'học kỳ ' + (number === 1 ? 'I' : 'II')
  return <section className={styles.dataSurface} aria-label="Chốt học kỳ">
    <AcademicToolbar><h2>Chốt học kỳ</h2></AcademicToolbar>
    <AcademicLedger rowKey="id" pagination={false} dataSource={view.terms} columns={[
      { title: 'Học kỳ', width: 120, className: styles.recordName, render: (_, term) => 'Học kỳ ' + (term.number === 1 ? 'I' : 'II') },
      { title: 'Trạng thái', render: (_, term) => term.closed ? 'Đã chốt, chỉ xem điểm' : 'Đang mở' },
      { title: 'Học sinh chưa đủ điểm', render: (_, term) => missingIn(view.students, term.number) },
      { title: 'Thao tác', align: 'right', render: (_, term) => {
        const missing = missingIn(view.students, term.number)
        return term.closed
          ? <Popconfirm title={'Mở lại ' + name(term.number) + '?'} okText="Mở lại" cancelText="Hủy"
            description={<p className={styles.confirmText}>Điểm được sửa trở lại và kết quả tính theo điểm đạt hiện hành. Chỉ mở được khi chưa phân lớp năm sau và chưa xác nhận tốt nghiệp.</p>}
            onConfirm={() => onSend(() => http.post('/terms/' + term.id + '/reopen'), 'Đã mở lại ' + name(term.number) + '.')}>
            <Button disabled={busy || view.terms.some(row => row.number > term.number && row.closed)}>Mở lại</Button></Popconfirm>
          : <Popconfirm title={'Chốt ' + name(term.number) + '?'} okText="Chốt" cancelText="Hủy"
            description={<p className={styles.confirmText}>{(term.end >= new Date().toLocaleDateString('sv-SE') ? 'Học kỳ này tới ngày ' + term.end.split('-').reverse().join('/') + ' mới kết thúc. ' : '') + (missing ? 'Còn ' + missing + ' học sinh chưa đủ điểm; chốt cả năm mà vẫn thiếu điểm thì tính là ở lại lớp. ' : '') +
              'Sau khi chốt không sửa được điểm, phân công và lớp của học kỳ này. Đổi điểm đạt về sau không ảnh hưởng.'}</p>}
            onConfirm={() => onSend(() => http.post('/terms/' + term.id + '/close'), 'Đã chốt ' + name(term.number) + '.')}>
            <Button disabled={busy || view.terms.some(row => row.number < term.number && !row.closed)}>Chốt</Button></Popconfirm>
      } },
    ]} />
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
      const { data } = await request()
      setPlacements({})
      const result = data?.autoPlacement
      setNotice([done, result?.placed ? 'Đã tự xếp lớp cho ' + result.placed + ' học sinh.' : '',
        result?.pending ? 'Còn ' + result.pending + ' học sinh đủ điều kiện chưa có lớp. Kiểm tra lớp và sĩ số năm sau.' : '']
        .filter(Boolean).join(' '))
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
  const yearClosed = view.terms.every(term => term.closed)
  const leavers = awaitingGraduation(rows)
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
    <TermClosing view={view} busy={busy} onSend={send} />
    {awaitingGraduation(view.students).length > 0 && !yearClosed &&
      <Alert type="warning" showIcon title="Chưa thể xác nhận tốt nghiệp lớp 12"
        description="Kết quả hoàn thành lớp 12 đang là dự kiến. Nút Xác nhận tốt nghiệp xuất hiện sau khi Admin chốt cả hai học kỳ của năm đang xem." />}
    {!view.nextYear && <NewYear key={nextStart} startYear={nextStart} busy={busy}
      onCreate={values => void send(() => http.post('/school-years', values), 'Đã tạo năm học ' + yearName(nextStart) + '. Có thể phân lớp cho học sinh.')} />}
    <section className={styles.dataSurface} aria-label="Danh sách xét lên lớp">
      {view.nextYear && <p className={styles.muted}>Để điều chỉnh lớp đã xếp, chọn năm học {yearName(nextStart)}, mở hồ sơ học sinh và chọn Chuyển lớp.</p>}
      <AcademicToolbar actions={<>
        {yearClosed && awaitingGraduation(view.students).length > 0 && <Popconfirm title={'Xác nhận tốt nghiệp cho ' + leavers.length + ' học sinh?'}
          okText="Xác nhận" cancelText="Hủy"
          description={<p className={styles.confirmText}>Áp dụng cho học sinh hoàn thành lớp 12 đang hiện trong danh sách theo bộ lọc. Tài khoản bị khóa, hồ sơ và điểm được giữ.</p>}
          onConfirm={() => void send(() => http.post('/promotion/graduates', { yearId, studentIds: leavers.map(row => row.id) }),
            'Đã xác nhận tốt nghiệp cho ' + leavers.length + ' học sinh.')}>
          <Button disabled={busy || !leavers.length}>Xác nhận tốt nghiệp ({leavers.length})</Button></Popconfirm>}
        {view.nextYear && <>
        <Button disabled={busy} onClick={() => setPlacements(suggestPlacements(view, placements))}>Tự chọn lớp</Button>
        <Button disabled={busy || !count} onClick={() => setPlacements({})}>Bỏ chọn</Button>
        <Button type="primary" disabled={!count} loading={busy} onClick={() => void send(() => http.post('/promotion', {
          placements: Object.entries(placements).map(([studentId, classId]) => ({ studentId: Number(studentId), classId })),
        }), 'Đã phân lớp năm học ' + yearName(nextStart) + ' cho ' + count + ' học sinh.')}>Lưu phân lớp ({count})</Button></>}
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
          { title: 'Kết quả', render: (_, row) => outcomeText(row) },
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
