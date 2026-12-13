import { Button, Checkbox, Form, Input } from 'antd'
import styles from './AuthModal.module.css'

export default function LoginForm({ onSubmit, onForgotPassword, feedback }) {
  return (
    <Form name="auth-login" layout="vertical" onFinish={onSubmit} className={styles.form}>
      <Form.Item
        label="Tên đăng nhập"
        name="username"
        rules={[{ required: true, whitespace: true, message: 'Nhập tên đăng nhập.' }]}
      >
        <Input autoComplete="username" />
      </Form.Item>
      <Form.Item
        label="Mật khẩu"
        name="password"
        rules={[{ required: true, message: 'Nhập mật khẩu.' }]}
      >
        <Input.Password autoComplete="current-password" />
      </Form.Item>

      <div className={styles.loginOptions}>
        <Form.Item name="remember" valuePropName="checked" noStyle>
          <Checkbox>Ghi nhớ đăng nhập</Checkbox>
        </Form.Item>
        <Button type="link" onClick={onForgotPassword}>Quên mật khẩu?</Button>
      </div>

      {feedback}
      <Button type="primary" htmlType="submit" block>
        Đăng nhập <span aria-hidden="true">→</span>
      </Button>
    </Form>
  )
}
