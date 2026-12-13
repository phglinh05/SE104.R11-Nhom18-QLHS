import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import navigation from '../../styles/navigation.module.css'
import styles from './MainLayout.module.css'

export function Breadcrumbs({ items }) {
  return (
    <nav className={styles.breadcrumb} aria-label="Đường dẫn">
      {items.map(({ label, to }, index) => (
        <Fragment key={index}>
          {index > 0 && <span aria-hidden="true">/</span>}
          {index === items.length - 1
            ? <span aria-current="page">{label}</span>
            : to ? <Link className={navigation.item} to={to}>{label}</Link> : <span>{label}</span>}
        </Fragment>
      ))}
    </nav>
  )
}
