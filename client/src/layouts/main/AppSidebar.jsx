import { Link, useLocation } from 'react-router-dom'
import { Tooltip } from 'antd'
import { brand, brandAsset } from '../../config/brand.js'
import { OutlineIcon } from '../../components/common/OutlineIcon.jsx'
import navigation from '../../styles/navigation.module.css'
import styles from './MainLayout.module.css'

export function AppSidebar({ groups, label, id, collapsed, activeMenu, menu,
  secondaryId, expandedMenu, onToggleModule, onCollapse, accountName, roleLabel, onLogout, onAccountSettings }) {
  return (
    <aside id={id} inert={collapsed} className={`${styles.sidebar} ${navigation.onDark}`}>
      <div className={styles.sidebarInner}>
        <div className={styles.brand}>
          <img src={brandAsset(brand.emblem)} width="38" height="38" alt="" />
          <div className={styles.brandText}>
            <strong>{brand.productPrefix} <span>{brand.productSuffix}</span></strong>
            <small>{brand.schoolName}</small>
          </div>
          <button type="button" className={`${styles.sidebarToggle} ${navigation.item}`}
            aria-label="Thu gọn sidebar chính" aria-controls={id} onClick={onCollapse}>
            <OutlineIcon path="m15 6-6 6 6 6" size={18} />
          </button>
        </div>
        <nav className={styles.primaryNavigation} aria-label={label}>
          {groups.map(({ label: group, items }) => (
            <div className={styles.navGroup} key={group ?? 'overview'} role={group ? 'group' : undefined} aria-label={group}>
              {group && <div className={styles.navGroupLabel} aria-hidden="true">{group}</div>}
              {items.map(item => {
                const active = item.key === activeMenu
                const entry = menu[item.key]
                return entry?.sections.length ? (
                  <button key={item.key} className={navigation.item} id={secondaryId + '-' + item.key} type="button"
                    aria-expanded={item.key === expandedMenu} aria-controls={secondaryId}
                    aria-current={active ? 'location' : undefined} onClick={() => onToggleModule(item.key)}>
                    {item.label}
                    <OutlineIcon className={styles.contextChevron} path="m9 6 6 6-6 6" size={12} />
                  </button>
                ) : entry ? (
                  <Link key={item.key} className={navigation.item} to={entry.to} aria-current={active ? 'page' : undefined}
                    onClick={active ? () => window.scrollTo(0, 0) : undefined}>{item.label}</Link>
                ) : (
                  <button key={item.key} className={navigation.item} type="button" disabled>{item.label}</button>
                )
              })}
            </div>
          ))}
        </nav>
        <div className={styles.sidebarAccount} role="group" aria-label="Thông tin tài khoản">
          <span className={styles.accountAvatar} aria-hidden="true">
            <OutlineIcon path="M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" size={16} />
          </span>
          {onAccountSettings ?
            <button type="button" className={`${styles.accountDetails} ${styles.accountSettings}`} onClick={onAccountSettings}
              aria-label="Chỉnh sửa tài khoản cá nhân"><strong>{accountName}</strong><small>{roleLabel}</small></button> :
            <div className={styles.accountDetails}><strong>{accountName}</strong><small>{roleLabel}</small></div>}
          {onLogout && <Tooltip title="Đăng xuất" placement="right" trigger={['hover', 'focus']}>
            <button type="button" className={`${styles.logout} ${navigation.item}`} onClick={onLogout} aria-label="Đăng xuất">
              <OutlineIcon path="M11 4H5v16h6 M10 12h11 m-4-4 4 4-4 4" size={18} />
            </button>
          </Tooltip>}
        </div>
      </div>
    </aside>
  )
}

export function SecondarySidebar({ id, title, sections, activeRoute, onClose, headingRef }) {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const current = sections?.flatMap(section => section.links).reduce((best, link) => {
    const query = Object.entries(link.query ?? {})
    if (activeRoute !== link.key || !query.every(([key, value]) => params.get(key) === value)) return best
    return !best || query.length > Object.keys(best.query ?? {}).length ? link : best
  }, null)

  return (
    <aside id={id} className={styles.secondarySidebar} aria-labelledby={title ? id + '-title' : undefined}
      aria-hidden={!title} onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.stopPropagation()
        onClose()
      }}>
      {title && <>
        <div className={styles.secondaryHeader}>
          <h2 id={id + '-title'} ref={headingRef} tabIndex={-1}>{title}</h2>
          <button type="button" className={`${styles.sidebarToggle} ${navigation.item}`} onClick={onClose} aria-label={'Thu gọn điều hướng ' + title}>
            <OutlineIcon path="M4 4h16v16H4z M9 4v16 m6-11-3 3 3 3" />
          </button>
        </div>
        <nav className={styles.secondaryNavigation} aria-label={'Điều hướng ' + title}>
          {sections.map(section => (
            <div key={section.label} role="group" aria-label={section.label}>
              <div className={styles.contextLabel}>{section.label}</div>
              {section.links.map(link => (
                <Link className={navigation.item} key={link.to} to={link.to}
                  aria-current={current === link ? 'page' : undefined}>{link.label}</Link>
              ))}
            </div>
          ))}
        </nav>
      </>}
    </aside>
  )
}
