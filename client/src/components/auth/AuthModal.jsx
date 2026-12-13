import { useState } from 'react'
import { Alert, Modal } from 'antd'
import { brand, brandAsset } from '../../config/brand.js'
import LoginForm from './LoginForm.jsx'
import styles from './AuthModal.module.css'

function AuthContent() {
  const [feedback, setFeedback] = useState('')
  const notice = feedback && <Alert className={styles.notice} type="info" showIcon title={feedback} />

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
            onSubmit={() => setFeedback('Đăng nhập chưa được kết nối với máy chủ.')}
            onForgotPassword={() => setFeedback('Chức năng quên mật khẩu chưa được kết nối với máy chủ.')}
            feedback={notice}
          />
        </div>
      </div>
    </div>
  )
}

export default function AuthModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="Đăng nhập"
      closable={{ 'aria-label': 'Đóng cửa sổ xác thực' }}
      width="min(clamp(46rem, 58.4vw, 60rem), calc(100% - 32px))"
      centered
      footer={null}
      keyboard
      mask={{ closable: true }}
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      destroyOnHidden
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
      <AuthContent />
    </Modal>
  )
}
