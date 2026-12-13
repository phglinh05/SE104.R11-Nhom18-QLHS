import { Alert, Button } from 'antd'

export function ErrorState({ title = 'Đã xảy ra lỗi', description, onRetry, retrying = false }) {
  return (
    <Alert
      type="error"
      showIcon
      title={title}
      description={description}
      action={onRetry && <Button onClick={onRetry} loading={retrying}>Thử lại</Button>}
    />
  )
}
