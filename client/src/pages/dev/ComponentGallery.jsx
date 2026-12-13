import { useEffect, useState } from 'react'
import { Button, DatePicker, Form, Input, Select, Space } from 'antd'
import {
  ConfirmDialog, DataTable, EmptyState, ErrorState, FilterBar,
  FormSection, LoadingState, PageHeader, StatCard, StatusTag,
} from '../../components/common'
import styles from './ComponentGallery.module.css'

const palette = [
  ['Primary Navy', 'primary-navy'],
  ['Secondary Navy', 'secondary-navy'],
  ['Champagne Gold', 'champagne-gold'],
  ['Light Navy', 'light-navy'],
  ['Ivory', 'ivory'],
]

const rows = [
  { id: 'D01', name: 'Bản ghi A', status: 'success' },
  { id: 'D02', name: 'Bản ghi B', status: 'warning' },
  { id: 'D03', name: 'Bản ghi C', status: 'error' },
  { id: 'D04', name: 'Bản ghi D', status: 'information' },
]

const statuses = [
  { value: 'success', label: 'Thành công' },
  { value: 'warning', label: 'Cảnh báo' },
  { value: 'error', label: 'Lỗi' },
  { value: 'information', label: 'Thông tin' },
]

const columns = [
  { title: 'Mã demo', dataIndex: 'id' },
  { title: 'Tên', dataIndex: 'name' },
  { title: 'Trạng thái', dataIndex: 'status', render: (status) => <StatusTag status={status} /> },
]

export default function ComponentGallery() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState()
  const [page, setPage] = useState(1)
  const [records, setRecords] = useState(rows)
  const [confirmingRemoval, setConfirmingRemoval] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [retryState, setRetryState] = useState('error')
  const [paletteValues] = useState(() => {
    if (typeof document === 'undefined') return {}
    const tokens = getComputedStyle(document.documentElement)
    return Object.fromEntries(palette.map(([, token]) => [
      token, tokens.getPropertyValue('--color-' + token).trim().toUpperCase(),
    ]))
  })
  const query = search.trim().toLocaleLowerCase('vi')
  const visibleRows = records.filter((row) =>
    (!status || row.status === status) &&
    [row.id, row.name].some((value) => value.toLocaleLowerCase('vi').includes(query)),
  )

  useEffect(() => {
    if (retryState !== 'loading') return
    const timer = setTimeout(() => setRetryState('success'), 650)
    return () => clearTimeout(timer)
  }, [retryState])

  function resetFilters() {
    setSearch('')
    setStatus(undefined)
    setPage(1)
  }

  function updateSearch(event) {
    setSearch(event.target.value)
    setPage(1)
  }

  function updateStatus(value) {
    setStatus(value)
    setPage(1)
  }

  return (
    <main className={styles.gallery}>
      <PageHeader
        title="Component Gallery"
        description="Dữ liệu demo chỉ dùng để kiểm tra giao diện."
        actions={<Button href="/">Về trang chủ</Button>}
      />

      <section className={styles.section} aria-labelledby="gallery-foundations">
        <h2 id="gallery-foundations">Màu thương hiệu và typography</h2>
        <ul className={styles.palette}>
          {palette.map(([label, token]) => (
            <li key={token}>
              <span className={styles.swatch} style={{ background: 'var(--color-' + token + ')' }} />
              {label}
              <span className={styles.hex}>{paletteValues[token]}</span>
            </li>
          ))}
        </ul>
        <p className={styles.display}>Quản lý học sinh</p>
        <p className={styles.heading}>Tiêu đề trang · Source Sans 3</p>
        <p className={styles.sectionHeading}>Tiêu đề mục</p>
        <p className={styles.cardHeading}>Tiêu đề card</p>
        <p>Nội dung · Tiếng Việt đầy đủ dấu</p>
        <small className={styles.caption}>Chú thích</small>
      </section>

      <section className={styles.section} aria-labelledby="gallery-form">
        <h2 id="gallery-form">Nút và biểu mẫu</h2>
        <Form layout="vertical" onFinish={({ name }) => setFeedback('Đã lưu demo: ' + name)}>
          <FormSection title="Thông tin demo" description="Dữ liệu chỉ hiển thị trong phiên hiện tại.">
            <div className={styles.fields}>
              <Form.Item label="Tên demo" name="name" rules={[{ required: true, whitespace: true, message: 'Nhập tên demo' }]}>
                <Input allowClear />
              </Form.Item>
              <Form.Item label="Trạng thái demo" name="status">
                <Select options={statuses} allowClear />
              </Form.Item>
              <Form.Item label="Ngày demo" name="date">
                <DatePicker className={styles.fullWidth} />
              </Form.Item>
            </div>
          </FormSection>
          <Space wrap size="small">
            <Button type="primary" htmlType="submit">Lưu demo</Button>
            <Button onClick={() => setFeedback('Đã chọn thao tác phụ.')}>Thao tác phụ</Button>
            <Button danger onClick={() => setConfirmingRemoval(true)} disabled={!records.length}>Xóa bản ghi cuối</Button>
            <Button disabled>Chưa khả dụng</Button>
          </Space>
          <div role="status" className={styles.feedbackText}>{feedback}</div>
        </Form>
      </section>

      <section className={styles.section} aria-labelledby="gallery-table">
        <h2 id="gallery-table">Bảng, bộ lọc và trạng thái</h2>
        <div className={styles.stack}>
          <FilterBar
            search={<Input aria-label="Tìm bản ghi" placeholder="Tên hoặc mã demo" value={search} onChange={updateSearch} />}
            filters={<Select className={styles.filterSelect} aria-label="Lọc theo trạng thái" placeholder="Tất cả trạng thái" options={statuses} value={status} allowClear onChange={updateStatus} />}
            actions={<Button onClick={resetFilters}>Xóa bộ lọc</Button>}
          />
          <DataTable
            columns={columns}
            dataSource={visibleRows}
            rowKey="id"
            pagination={{ pageSize: 2, current: page, onChange: setPage }}
            emptyText="Không có bản ghi phù hợp"
          />
          <div><StatusTag />{statuses.map(({ value }) => <StatusTag key={value} status={value} />)}</div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="gallery-states">
        <h2 id="gallery-states">Thống kê và phản hồi</h2>
        <div className={styles.fields}>
          <StatCard label="Số bản ghi demo" value={records.length} supportingText="Cập nhật khi xác nhận xóa bản ghi." />
          <div>
            <h3 className={styles.cardHeading}>Đang tải</h3>
            <LoadingState />
          </div>
          <div>
            <h3 className={styles.cardHeading}>Dữ liệu trống</h3>
            <EmptyState description="Chưa có mục nào trong nhóm demo." />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="gallery-retry">
        <h2 id="gallery-retry">Lỗi và thử lại</h2>
        {retryState === 'error' && <ErrorState description="Lỗi mô phỏng khi đọc dữ liệu." onRetry={() => setRetryState('loading')} />}
        {retryState === 'loading' && <LoadingState label="Đang thử lại…" />}
        {retryState === 'success' && (
          <Space wrap>
            <span role="status">Đã thử lại thành công.</span>
            <Button onClick={() => setRetryState('error')}>Mô phỏng lại lỗi</Button>
          </Space>
        )}
      </section>

      <ConfirmDialog
        open={confirmingRemoval}
        title="Xóa bản ghi demo?"
        description="Bản ghi cuối sẽ bị xóa khỏi bảng demo trong phiên này."
        confirmText="Xóa"
        danger
        onCancel={() => setConfirmingRemoval(false)}
        onConfirm={() => {
          setRecords((current) => current.slice(0, -1))
          setPage(1)
          setConfirmingRemoval(false)
          setFeedback('Đã xóa bản ghi demo.')
        }}
      />
    </main>
  )
}
