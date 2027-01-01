import { useState } from 'react'
import { Alert, Button, Descriptions, Form, Input, Modal } from 'antd'
import { apiMessage, http } from '../../api/http.js'

export default function AccountSettings({ user, onClose, onLogout }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function changePassword({ currentPassword, newPassword }) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await http.post('/auth/me/password', { currentPassword, newPassword })
      onLogout()
    } catch (issue) {
      setError(apiMessage(issue))
    } finally {
      setPending(false)
    }
  }

  return <Modal open title="Tài khoản cá nhân" footer={null} onCancel={() => !pending && onClose()}
    closable={!pending} keyboard={!pending} mask={{ closable: !pending }}>
    {error && <Alert type="error" showIcon title={error} />}
    <Descriptions column={1} size="small" items={[
      { key: 'name', label: 'Họ và tên', children: user.name || '—' },
      { key: 'username', label: 'Tên đăng nhập', children: user.username || '—' },
      { key: 'email', label: 'Email tài khoản', children: user.email || '—' },
    ]} />
    <Form layout="vertical" disabled={pending} onFinish={changePassword}>
      <h3>Đổi mật khẩu</h3>
      <Form.Item label="Mật khẩu hiện tại" name="currentPassword" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại.' }]}>
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      <Form.Item label="Mật khẩu mới" name="newPassword" rules={[{ required: true, min: 8, message: 'Nhập ít nhất 8 ký tự.' }]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item label="Nhập lại mật khẩu mới" name="confirmation" dependencies={['newPassword']}
        rules={[({ getFieldValue }) => ({ validator: (_, value) => value && value === getFieldValue('newPassword')
          ? Promise.resolve() : Promise.reject(new Error('Mật khẩu xác nhận chưa khớp.')) })]}>
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={pending}>Đổi mật khẩu và đăng nhập lại</Button>
    </Form>
  </Modal>
}
