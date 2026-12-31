import { useEffect, useState } from 'react'
import { Alert, Modal } from 'antd'
import { http } from '../../api/http.js'
import { brand, brandAsset } from '../../config/brand.js'
import LoginForm from './LoginForm.jsx'
import { createSubmission } from '../common/asyncOperation.js'
import styles from './AuthModal.module.css'

const authErrors = {
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  TOO_MANY_ATTEMPTS: 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.',
  unauthorized: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  forbidden: 'Tài khoản không có quyền đăng nhập.',
  validation: 'Vui lòng kiểm tra thông tin đăng nhập.',
  network: 'Không thể kết nối. Hãy kiểm tra mạng và thử lại.',
  server: 'Máy chủ chưa thể xử lý đăng nhập. Vui lòng thử lại.',
}

function AuthContent({ authenticate, sessionError }) {
  const [feedback, setFeedback] = useState('')
  const [forgotPassword, setForgotPassword] = useState(false)
  const [supportEmail, setSupportEmail] = useState('')
  const [submit] = useState(() => createSubmission())
  const [operation, setOperation] = useState({ status: 'idle' })
  const error = operation.error
  const errorText = error ? (authErrors[error.code] ?? authErrors[error.kind] ?? authErrors.server) : authErrors[sessionError]
  useEffect(() => {
    if (!forgotPassword) return
    const controller = new AbortController()
    http.get('/auth/password-support', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setSupportEmail(data.email ?? '')
    }, () => {
      if (!controller.signal.aborted) setSupportEmail('')
    })
    return () => controller.abort()
  }, [forgotPassword])

  const notice = forgotPassword ? <Alert className={styles.notice} type="info" showIcon
    title="Liên hệ quản trị viên của trường để được cấp lại mật khẩu."
    description={supportEmail && <>
      Gửi tên đăng nhập qua email <a href={'mailto:' + supportEmail.split('@').map(encodeURIComponent).join('@')}>{supportEmail}</a>.
    </>} /> : (feedback || errorText) && <Alert className={styles.notice} type={errorText && !feedback ? 'error' : 'info'}
    showIcon title={feedback || errorText} />

  return (
    <div className={styles.panels}>
      <aside className={styles.campus}>
        <img
          src={brandAsset(brand.clocktower)}
          alt=""
          width={brand.clocktower.width}
          height={brand.clocktower.height}
        />
        <div className={styles.campusCopy}>
          <p className={styles.schoolName}>{brand.schoolName}</p>
          <p className={styles.campusTitle}>
            <span>{brand.productPrefix}</span>{' '}
            <span>{brand.productSuffix}</span>
          </p>
          <p className={styles.campusName}>{brand.vietnameseName}</p>
          <p className={styles.campusEnglishName} lang="en">{brand.englishName}</p>
        </div>
      </aside>

      <div className={styles.formPanel}>
        <div className={styles.loginContent}>
          <h2>Đăng nhập</h2>
          <LoginForm
            onSubmit={values => {
              setForgotPassword(false)
              if (!authenticate) return setFeedback('Đăng nhập chưa được kết nối với máy chủ.')
              setFeedback('')
              return submit(() => authenticate(values), setOperation)
            }}
            onForgotPassword={() => setForgotPassword(true)}
            pending={operation.status === 'submitting'}
            fieldErrors={error?.kind === 'validation' ? error.fields : undefined}
            feedback={notice}
          />
        </div>
      </div>
    </div>
  )
}

function wrapTab(event) {
  if (event.key !== 'Tab') return
  const controls = [...event.currentTarget.querySelectorAll('button, input, a[href], [tabindex]')]
    .filter(node => node.tabIndex >= 0 && !node.disabled && node.getAttribute('aria-disabled') !== 'true' && node.getClientRects().length)
  const first = controls[0]
  const last = controls.at(-1)
  if (!first) return
  if (event.shiftKey ? event.target === first : event.target === last) {
    event.preventDefault()
    const next = event.shiftKey ? last : first
    next.focus()
  }
}

export default function AuthModal({ open, onClose, afterClose, authenticate, sessionError }) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      afterClose={afterClose}
      title="Đăng nhập"
      closable={{ 'aria-label': 'Đóng cửa sổ xác thực' }}
      width="min(clamp(46rem, 58.4vw, 60rem), calc(100% - 32px))"
      centered
      footer={null}
      keyboard
      mask={{ closable: true }}
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      destroyOnHidden
      modalRender={node => <div onKeyDown={wrapTab}>{node}</div>}
      rootClassName={styles.root}
      styles={{ container: { padding: 0 } }}
      classNames={{
        container: styles.container,
        header: styles.visuallyHidden,
        close: styles.close,
        mask: styles.mask,
      }}
      transitionName="qlhs-auth-dialog"
      maskTransitionName="qlhs-auth-mask"
    >
      <AuthContent authenticate={authenticate} sessionError={sessionError} />
    </Modal>
  )
}
