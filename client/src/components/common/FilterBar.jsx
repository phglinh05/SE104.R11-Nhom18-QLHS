import styles from './common.module.css'

export function FilterBar({ search, filters, actions, label = 'Tìm kiếm và lọc' }) {
  return (
    <div role="group" aria-label={label} className={styles.filterBar}>
      <div className={styles.controls}>
        {search}
        {filters}
      </div>
      {actions && <div className={styles.controls}>{actions}</div>}
    </div>
  )
}
