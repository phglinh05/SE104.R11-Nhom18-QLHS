import { useEffect, useId, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { productName, productTitle } from '../../config/brand.js'
import { roleNavigation } from '../../config/roleNavigation.js'
import tokens from '../../styles/internalTokens.module.css'
import { AppHeader } from './AppHeader.jsx'
import { AppSidebar, SecondarySidebar } from './AppSidebar.jsx'
import styles from './MainLayout.module.css'

export default function MainLayout({ role, menu, activeMenu, activeRoute, breadcrumbs, accountLabel, onLogout, onAccountSettings, outletContext }) {
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 48rem)').matches,
  )
  const location = useLocation()
  const [disclosure, setDisclosure] = useState({ location, override: undefined })
  if (disclosure.location !== location) setDisclosure({ location, override: undefined })
  const routeMenu = menu[activeMenu]?.sections.length ? activeMenu : null
  const expandedMenu = disclosure.location === location && disclosure.override !== undefined
    ? disclosure.override
    : routeMenu
  const primaryId = useId()
  const secondaryId = useId()
  const primaryToggle = useRef(null)
  const headingRef = useRef(null)
  const focusPanel = useRef(false)
  const navigation = roleNavigation[role]
  const pageTitle = breadcrumbs.at(-1)?.label
  const sections = menu[expandedMenu]?.sections
  const secondaryTitle = sections?.length
    ? navigation.groups.flatMap(group => group.items).find(item => item.key === expandedMenu)?.label
    : undefined

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} — ${productName}` : productTitle
    return () => { document.title = productTitle }
  }, [pageTitle])

  useEffect(() => {
    if (!focusPanel.current) return
    focusPanel.current = false
    headingRef.current?.focus({ preventScroll: !window.matchMedia('(max-width: 56rem)').matches })
  }, [expandedMenu])

  function closeSecondary() {
    const target = collapsed ? primaryToggle.current : document.getElementById(secondaryId + '-' + expandedMenu)
    target?.focus({ preventScroll: true })
    setDisclosure({ location, override: null })
  }

  function toggleModule(key) {
    if (key === expandedMenu) {
      closeSecondary()
      return
    }
    focusPanel.current = true
    setDisclosure({ location, override: key })
  }

  return (
    <div className={`${tokens.internal} ${styles.layout} ${collapsed ? styles.collapsed : ''} ${secondaryTitle ? styles.secondaryOpen : ''}`}>
      <AppHeader breadcrumbs={breadcrumbs} primaryId={primaryId} expanded={!collapsed}
        toggleRef={primaryToggle} onToggle={() => setCollapsed(value => !value)} />
      <AppSidebar groups={navigation.groups} label={navigation.navigationLabel}
        id={primaryId} collapsed={collapsed}
        activeMenu={activeMenu} menu={menu} secondaryId={secondaryId} expandedMenu={expandedMenu}
        onCollapse={() => {
          primaryToggle.current?.focus({ preventScroll: true })
          setCollapsed(true)
        }}
        onToggleModule={toggleModule} accountName={accountLabel ?? 'Tài khoản demo'}
        roleLabel={navigation.accountLabel} onLogout={onLogout} onAccountSettings={onAccountSettings} />
      <SecondarySidebar id={secondaryId} title={secondaryTitle} sections={sections}
        activeRoute={activeRoute} onClose={closeSecondary} headingRef={headingRef} />
      <div className={styles.workspace}>
        <main className={styles.content}><Outlet context={outletContext} /></main>
      </div>
    </div>
  )
}
