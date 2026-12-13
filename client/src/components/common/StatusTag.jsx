import { Tag } from 'antd'

const labels = {
  neutral: 'Mặc định',
  success: 'Thành công',
  warning: 'Cảnh báo',
  error: 'Lỗi',
  information: 'Thông tin',
}

const colors = {
  success: 'success',
  warning: 'warning',
  error: 'error',
  information: 'processing',
}

export function StatusTag({ status = 'neutral', children }) {
  return <Tag color={colors[status]}>{children ?? labels[status] ?? labels.neutral}</Tag>
}
