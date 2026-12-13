import { Card, Statistic } from 'antd'
import styles from './common.module.css'

const valueStyle = {
  fontSize: 'var(--font-size-statistic)',
  fontWeight: 'var(--font-weight-semibold)',
}

export function StatCard({ label, value, icon, supportingText }) {
  return (
    <Card>
      <Statistic
        title={label}
        value={value}
        prefix={icon && <span aria-hidden="true">{icon}</span>}
        styles={{ content: valueStyle }}
      />
      {supportingText && <p className={styles.description}>{supportingText}</p>}
    </Card>
  )
}
