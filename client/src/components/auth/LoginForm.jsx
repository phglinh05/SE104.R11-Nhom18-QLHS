import { useEffect } from 'react'
import { Button, Checkbox, Form, Input } from 'antd'
import styles from './AuthModal.module.css'

export default function LoginForm({ onSubmit, onForgotPassword, feedback, pending = false, fieldErrors }) {
  const [form] = Form.useForm()
  useEffect(() => {
    if (!fieldErrors) return
    form.setFields(['username', 'password'].flatMap(name => {
      const errors = [fieldErrors[name]].flat().filter(value => typeof value === 'string')
      return errors.length ? [{ name, errors }] : []
    }))
  }, [fieldErrors, form])

  return (
    <Form form={form} name="auth-login" layout="vertical" onFinish={pending ? undefined : onSubmit}
      disabled={pending} aria-busy={pending} className={styles.form}>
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
      <Button type="primary" htmlType="submit" loading={pending} block>
        Đăng nhập <span aria-hidden="true">→</span>
      </Button>
    </Form>
  )
}
