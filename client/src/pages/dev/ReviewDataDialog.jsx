import { useState } from 'react'
import { Alert, Modal } from 'antd'
import { readAcademicData } from '../../features/admin/academics/academicData.js'
import { writeAcademicSnapshot } from '../../features/admin/academics/useAcademicSnapshot.js'
import { planReviewData } from './reviewData.js'

export function ReviewDataDialog({ plan, onClose, onSaved }) {
  const [error, setError] = useState('')
  function apply() {
    try {
      const { data, loadError } = readAcademicData()
      if (loadError) throw new Error('Không đọc được kho học vụ. Dữ liệu chưa được thay đổi.')
      const latest = planReviewData(data)
      if (JSON.stringify([plan.additions, plan.notices]) !== JSON.stringify([latest.additions, latest.notices])) {
        throw new Error('Kho học vụ đã thay đổi. Đóng và mở lại bản xem trước.')
      }
      writeAcademicSnapshot(latest.next)
      onSaved(latest.additions.length)
    } catch (problem) {
      setError(problem.message)
    }
  }
  return <Modal open title="Xem trước dữ liệu dùng chung" onCancel={onClose} onOk={apply}
    okText="Bổ sung dữ liệu" cancelText="Đóng" okButtonProps={{ disabled: !plan.additions.length }}>
    {error && <Alert type="error" title={error} />}
    <p>{plan.additions.length ? `Sẽ bổ sung ${plan.additions.length} mục cho lớp 10A1 và hồ sơ HS001.` : 'Không có mục mới để bổ sung.'}</p>
    {plan.additions.length > 0 && <ul>{plan.additions.map(item => <li key={item}>{item}</li>)}</ul>}
    {plan.notices.length > 0 && <ul>{plan.notices.map(item => <li key={item}>{item}</li>)}</ul>}
  </Modal>
}
