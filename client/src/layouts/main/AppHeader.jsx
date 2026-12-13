import { Breadcrumbs } from './Breadcrumbs.jsx'
import { OutlineIcon } from '../../components/common/OutlineIcon.jsx'
import navigation from '../../styles/navigation.module.css'
import styles from './MainLayout.module.css'

export function AppHeader({ breadcrumbs, primaryId, expanded, toggleRef, onToggle }) {
  return (
    <header className={styles.header}>
      <div className={styles.headerNavigation}>
        <button type="button" ref={toggleRef} className={`${styles.primaryToggle} ${navigation.item}`}
          aria-label={expanded ? 'Thu gọn điều hướng chính' : 'Mở điều hướng chính'}
          aria-expanded={expanded} aria-controls={primaryId} onClick={onToggle}>
          <OutlineIcon path="M4 5h16v14H4z M10 5v14" size={16} />
        </button>
        <Breadcrumbs items={breadcrumbs} />
      </div>
    </header>
  )
}
