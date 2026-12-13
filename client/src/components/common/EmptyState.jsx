import { Empty } from 'antd'

export function EmptyState({ title = 'Chưa có dữ liệu', description, action }) {
  return (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={<><strong>{title}</strong>{description && <div>{description}</div>}</>}
    >
      {action}
    </Empty>
  )
}
