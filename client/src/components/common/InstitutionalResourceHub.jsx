import { Link } from 'react-router-dom'
import { brand, brandAsset, productTitle } from '../../config/brand.js'
import navigation from '../../styles/navigation.module.css'
import { OutlineIcon } from './OutlineIcon.jsx'
import styles from './InstitutionalResourceHub.module.css'

function ResourceAction({ label, href, onSelect, internal }) {
  const content = (
    <>
      <span>{label}</span>
      <OutlineIcon size={14} path="M6 18 18 6M8 6h10v10" />
    </>
  )

  const linkClass = `${styles.action} ${navigation.item}`
  if (href && internal) return <Link className={linkClass} to={href}>{content}</Link>

  return href
    ? <a className={linkClass} href={href}>{content}</a>
    : <button className={styles.action} type="button" onClick={onSelect}>{content}</button>
}

export function InstitutionalResourceHub({ groups }) {
  return (
    <footer className={styles.hub}>
      <div className={`${styles.surface} ${navigation.onDark}`}>
        <div className={styles.brand}>
          <img src={brandAsset(brand.emblem)} width="44" height="44" alt="" />
          <p className={styles.wordmark}>{brand.productPrefix} <span>{brand.productSuffix}</span></p>
          <p className={styles.systemName} lang="en">{brand.englishName}</p>
        </div>

        <nav className={styles.navigation} aria-label="Thao tác nghiệp vụ">
          {groups.map(({ label, actions }) => (
            <div key={label} role="group" aria-label={label}>
              <p className={styles.groupLabel} aria-hidden="true">{label}</p>
              <ul>
                {actions.map(action => (
                  <li key={action.label}><ResourceAction {...action} /></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles.institution}>
          <p className={styles.schoolName}>{brand.schoolName}</p>
          <p>Trường giả định phục vụ đồ án.</p>
        </div>
      </div>

      <div className={styles.bottom}>
        <span>{productTitle}</span>
        <span>SE104.R11 · Nhóm 18</span>
      </div>
    </footer>
  )
}
