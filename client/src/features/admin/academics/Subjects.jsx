import { useState } from 'react'
import { Button, Input, Popconfirm } from 'antd'
import { AcademicLedger, AcademicLink, AcademicToolbar, Heading, SearchField, SelectField } from './academicUi.jsx'
import { find, newId, normalize, removeSubject, saveSubject } from './academicData.js'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './Academics.module.css'

function SubjectForm({ subject, save, onClose }) {
  const [name, setName] = useState(subject?.name ?? '')
  const [submit, saving] = useSaving(save)
  const { confirmLeave } = useUnsavedChanges(name !== (subject?.name ?? ''), 'Tên môn có thay đổi chưa lưu. Rời biểu mẫu?')
  return <form className={styles.paperForm} onSubmit={async event => {
    event.preventDefault()
    const id = subject?.id ?? newId('MH')
    if (await submit(current => saveSubject(current, { id, name, active: find(current.subjects, id)?.active ?? true }))) onClose()
  }}>
    <h2>{subject ? 'Đổi tên môn' : 'Thêm môn học'}</h2>
    <label className={styles.field}>Tên môn<Input required maxLength={80} value={name} onChange={event => setName(event.target.value)} /></label>
    <div className={styles.actions}><Button type="primary" htmlType="submit" loading={saving}>Lưu tên môn</Button>
      <Button onClick={() => confirmLeave(onClose)}>Hủy</Button></div>
  </form>
}

export function Subjects({ data, save, query }) {
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState(query.get('status') ?? '')
  const rows = data.subjects.filter(row => normalize(row.id + ' ' + row.name).includes(normalize(search)) &&
    (!filter || row.active === (filter === 'active')))
  const context = query.get('classId')
  return <>
    <Heading title="Danh mục môn học" actions={editing === null && <Button type="primary" onClick={() => setEditing('')}>Thêm môn</Button>} />
    {editing !== null && <SubjectForm key={editing} subject={find(data.subjects, editing)} save={save} onClose={() => setEditing(null)} />}
    <section className={styles.dataSurface}>
      <AcademicToolbar actions={<span>{rows.length} môn</span>}>
        <SearchField label="Tìm môn học" placeholder="Tên hoặc mã môn" value={search} onChange={event => setSearch(event.target.value)} />
        <SelectField label="Trạng thái" value={filter} onChange={event => setFilter(event.target.value)}><option value="">Tất cả</option><option value="active">Đang áp dụng</option><option value="inactive">Ngừng áp dụng</option></SelectField>
      </AcademicToolbar>
      <AcademicLedger directory rowKey="id" pagination={false} scroll={{ x: 620 }} dataSource={rows}
        emptyText={data.subjects.length ? 'Không tìm thấy môn học phù hợp với bộ lọc' : 'Chưa có môn học'} columns={[
        { title: 'STT', width: 55, align: 'right', render: (_, row, index) => index + 1 },
        { title: 'Mã môn', dataIndex: 'id', className: styles.identifier },
        { title: 'Tên môn học', dataIndex: 'name', className: styles.recordName, sorter: (a, b) => a.name.localeCompare(b.name, 'vi') },
        { title: 'Trạng thái', render: (_, row) => row.active ? 'Đang áp dụng' : 'Ngừng áp dụng' },
        { title: 'Thao tác', render: (_, row) => <div className={styles.actions}>
          <Button type="link" disabled={editing !== null} onClick={() => setEditing(row.id)}>Đổi tên</Button>
          <Popconfirm title={row.active ? 'Ngừng áp dụng môn học?' : 'Áp dụng lại môn học?'}
            description={row.active ? 'Từ các học kỳ chưa kết thúc, môn này không nhập điểm, không phân công và không tính vào TB học kỳ nữa. Học kỳ đã qua, điểm và báo cáo đã lưu được giữ nguyên.' : 'Môn được nhập điểm và tính vào TB học kỳ trở lại trong các học kỳ chưa kết thúc.'}
            onConfirm={() => save(current => {
              const subject = find(current.subjects, row.id)
              if (!subject) throw new Error('Không tìm thấy môn học.')
              return saveSubject(current, { ...subject, active: !subject.active })
            })}>
            <Button type="link" disabled={editing !== null}>{row.active ? 'Ngừng áp dụng' : 'Áp dụng lại'}</Button>
          </Popconfirm>
          <Popconfirm title={'Xóa môn ' + row.name + '?'} description="Phân công giảng dạy của môn cũng bị xóa. Môn đã có điểm hoặc báo cáo thì không xóa được."
            okText="Xóa" cancelText="Hủy" onConfirm={() => save(current => removeSubject(current, row.id))}>
            <Button type="link" danger disabled={editing !== null}>Xóa</Button>
          </Popconfirm>
          <AcademicLink to="teacherAssignments" query={{ subjectId: row.id, classId: context }}>Phân công</AcademicLink>
        </div> },
      ]} />
    </section>
  </>
}
