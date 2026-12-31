import { useState } from 'react'
import { Alert, Button, Form, Input, Modal } from 'antd'
import { apiMessage, http } from '../../api/http.js'

export default function AccountSettings({ user, onClose, onSaved, onLogout }) {
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')

  async function submit(kind, request, success) {
    if (pending) return
    setPending(kind)
    setError('')
    try {
      await request()
      success()
    } catch (issue) {
      setError(apiMessage(issue))
    } finally {
      setPending('')
    }
  }

  return <Modal open title="Tài khoản cá nhân" footer={null} onCancel={() => !pending && onClose()}
    closable={!pending} keyboard={!pending} mask={{ closable: !pending }}>
    {error && <Alert type="error" showIcon title={error} />}
    <Form layout="vertical" disabled={Boolean(pending)} initialValues={{ name: user.name }}
      onFinish={({ name }) => submit('profile', () => http.patch('/auth/me', { name }), onSaved)}>
      <Form.Item label="Tên đăng nhập"><Input readOnly value={user.username} /></Form.Item>
      <Form.Item label="Email tài khoản"><Input readOnly value={user.email} /></Form.Item>
      <Form.Item label="Họ và tên" name="name" rules={[{ required: true, whitespace: true, message: 'Nhập họ và tên.' }]}>
        <Input maxLength={100} autoComplete="name" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={pending === 'profile'}>Lưu thông tin</Button>
    </Form>
    <h3>Đổi mật khẩu</h3>
    <Form layout="vertical" disabled={Boolean(pending)}
      onFinish={({ currentPassword, newPassword }) => submit('password',
        () => http.post('/auth/me/password', { currentPassword, newPassword }), onLogout)}>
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
      <Button type="primary" htmlType="submit" loading={pending === 'password'}>Đổi mật khẩu và đăng nhập lại</Button>
    </Form>
  </Modal>
}
