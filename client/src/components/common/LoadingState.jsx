import { Spin } from 'antd'
import styles from './common.module.css'

export function LoadingState({ label = 'Đang tải…' }) {
  return (
    <div role="status" className={styles.feedback}>
      <div aria-hidden="true"><Spin /></div>
      <span>{label}</span>
    </div>
  )
}
