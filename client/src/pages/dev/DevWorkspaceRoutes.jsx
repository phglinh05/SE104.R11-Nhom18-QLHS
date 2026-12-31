import { lazy, useEffect, useState } from 'react'
import { Alert, Button, message, Modal } from 'antd'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { InstitutionalResourceHub, PageHeader } from '../../components/common'
import { roleNavigation } from '../../config/roleNavigation.js'
import AcademicWorkspace from '../../features/admin/academics/AcademicWorkspace.jsx'
import AccountSettings from '../../layouts/main/AccountSettings.jsx'
import MainLayout from '../../layouts/main/MainLayout.jsx'
import { devRoutes, devWorkspacePath, matchDevWorkspace, workspaceBreadcrumbs, workspaceNavigation, workspaceRoutes } from '../../routes/workspaceRoutes.js'
import { SelectField } from '../../features/admin/academics/academicUi.jsx'
import { eligibleAccounts, useDevIdentity } from './useDevIdentity.js'
import { accountIdentity, roles } from '../../features/admin/academics/accountData.js'
import { feId } from '../../features/admin/academics/serverAcademicData.js'
import { useApiToken } from '../../api/useApiToken.js'
import { clearApiToken } from '../../api/http.js'
import { sessionExpired, signOut, useServerUser } from '../../api/session.js'

const AdminDashboard = lazy(() => import('../../features/admin/dashboard/AdminDashboard.jsx'))
const TeacherWorkspace = lazy(() => import('../../features/teacher/TeacherWorkspace.jsx'))
const StudentWorkspace = lazy(() => import('../../features/student/StudentWorkspace.jsx'))
const academicMenus = new Set(['students', 'classes', 'teachers', 'subjects', 'grades', 'reports', 'regulations', 'accounts'])
const menus = Object.fromEntries(Object.keys(workspaceRoutes).map(role => [
  role, workspaceNavigation(role, devWorkspacePath),
]))

// Tài khoản đăng nhập thật (token) dùng chung dạng `principal` với phiên demo.
function serverIdentity(user, demo) {
  const kind = user.role === 'STUDENT' ? 'student' : user.role === 'TEACHER' ? 'teacher' : null
  const profile = kind ? { id: feId(kind, user.profileId) } : undefined
  return { ...demo, profile, principal: {
    account: { id: feId('account', user.id), username: user.username, role: user.role, profileId: profile?.id ?? '' },
    profile, name: user.name ?? user.username,
  }, login: () => null, logout: signOut }
}

function WorkspaceLayout({ role, onLogout, identity, server, onPasswordChanged }) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { pathname } = useLocation()
  const match = matchDevWorkspace(role, pathname)
  const breadcrumbs = [
    { label: roleNavigation[role].areaLabel },
    ...(match ? workspaceBreadcrumbs(role, match.route, match.params) : [{ label: 'Không tìm thấy trang' }]),
  ]
  return <><MainLayout role={role} menu={menus[role]} activeMenu={match?.route.menu}
    activeRoute={match?.route.key} breadcrumbs={breadcrumbs} onLogout={onLogout}
    accountLabel={identity.principal.name} outletContext={identity}
    onAccountSettings={server.user ? () => setSettingsOpen(true) : undefined} />
    {settingsOpen && server.user && <AccountSettings user={server.user} onClose={() => setSettingsOpen(false)}
      onSaved={() => { setSettingsOpen(false); server.retry(); message.success('Đã lưu thông tin tài khoản.') }}
      onLogout={onPasswordChanged} />}
  </>
}

function WorkspaceIndex({ role }) {
  return <Navigate replace to={devWorkspacePath(role, 'dashboard')} />
}

function LegacyAdminRoute() {
  const { search, hash } = useLocation()
  return <Navigate replace to={{ pathname: devWorkspacePath('ADMIN', 'dashboard'), search, hash }} />
}

function NotFound({ role }) {
  return (
    <section>
      <PageHeader title="Không tìm thấy trang" />
      <Link to={role ? devWorkspacePath(role, 'dashboard') : '/'}>Về trang chủ</Link>
    </section>
  )
}

export default function DevWorkspaceRoutes() {
  const navigate = useNavigate()
  const location = useLocation()
  const token = useApiToken()
  const server = useServerUser(token)
  const demoIdentity = useDevIdentity()
  const identity = token && server.user ? serverIdentity(server.user, demoIdentity) : demoIdentity
  const principal = identity.principal
  const clearSession = identity.logout

  useEffect(() => {
    if (location.pathname === devRoutes.root && location.state?.logout) {
      clearSession()
      navigate(devRoutes.root, { replace: true })
    }
  }, [clearSession, location.pathname, location.state, navigate])

  function logout() {
    if (token) return void signOut().finally(() => navigate('/', { replace: true }))
    if (location.pathname === devRoutes.root) return clearSession()
    navigate(devRoutes.root, { replace: true, state: { logout: true } })
  }

  function login(id) {
    const role = identity.login(id)
    if (!role) return false
    const requested = location.state?.requested
    const target = requested && matchDevWorkspace(role, requested.pathname) ? requested : devWorkspacePath(role, 'dashboard')
    navigate(target, { replace: true })
    return true
  }

  function passwordChanged() {
    clearApiToken()
    navigate('/', { replace: true })
    message.success('Đã đổi mật khẩu. Vui lòng đăng nhập lại.')
  }

  if (!token && sessionExpired()) return <Navigate to="/" replace state={{ sessionError: 'SESSION_EXPIRED' }} />
  // Bản build không có tài khoản thử: chưa đăng nhập thì về trang chủ để đăng nhập
  if (!token && !devRoutes.root) return <Navigate to="/" replace />
  if (token && server.status === 'loading') return <div role="status" style={{ padding: 'var(--space-32)' }}>Đang tải…</div>
  if (token && server.status === 'error') return <main style={{ padding: 'var(--space-32)' }}>
    <Alert type="error" showIcon title="Không đọc được thông tin tài khoản từ máy chủ."
      action={<><Button onClick={server.retry}>Thử lại</Button> <Button onClick={logout}>Đăng xuất</Button></>} />
  </main>

  const atHub = location.pathname.replace(/\/$/, '') === devRoutes.root
  if (atHub && location.state?.logout) return null
  if (atHub) return <DeveloperHub identity={identity} onLogin={login} onLogout={logout} />
  if (!principal) return <Navigate to={devRoutes.root || '/'} replace state={{ requested: {
    pathname: location.pathname, search: location.search, hash: location.hash,
  } }} />

  return (
    <Routes>
      <Route path={devRoutes.adminLegacy.slice(devRoutes.root.length + 1)} element={<LegacyAdminRoute />} />
      {Object.entries(workspaceRoutes).map(([role, records]) => (
        <Route key={role} path={role.toLowerCase()} element={role === principal.account.role
          ? <WorkspaceLayout role={role} onLogout={logout} identity={identity} server={server}
              onPasswordChanged={passwordChanged} />
          : <main style={{ padding: 'var(--space-32)' }}>
            <PageHeader title="Không có quyền truy cập" />
            <Link to={devRoutes.root || '/'}>{devRoutes.root ? 'Về Developer Resource Hub' : 'Về trang chủ'}</Link>
          </main>}>
          <Route index element={<WorkspaceIndex role={role} />} />
          {records.map(route => {
            const academic = role === 'ADMIN' && academicMenus.has(route.menu)
            return <Route key={route.key} path={route.path}
              element={academic ? <AcademicWorkspace role={role} route={route} /> : role === 'ADMIN' && route.key === 'dashboard' ? <AdminDashboard /> :
                role === 'TEACHER' ? <TeacherWorkspace route={route} /> : <StudentWorkspace route={route} />} />
          })}
          <Route path="*" element={<NotFound role={role} />} />
        </Route>
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

function DeveloperHub({ identity, onLogin, onLogout }) {
  const [open, setOpen] = useState(false)
  const [accountId, setAccountId] = useState('')
  const [error, setError] = useState('')
  const { data, principal, loadError } = identity
  const accounts = loadError ? [] : eligibleAccounts(data)
  return <main style={{ padding: 'var(--space-32)' }}>
    <PageHeader title="Developer Resource Hub" />
    {loadError && <Alert type="error" title="Không đọc được dữ liệu học vụ."
      action={<Button onClick={identity.refresh}>Thử lại</Button>} />}
    <InstitutionalResourceHub groups={[{
      label: 'Phiên làm việc',
      actions: principal ? [
        { label: 'Tiếp tục với ' + principal.name, href: devWorkspacePath(principal.account.role, 'dashboard'), internal: true },
        { label: 'Đăng xuất', onSelect: onLogout },
      ] : [{ label: 'Đăng nhập bằng tài khoản thử', onSelect: () => { setAccountId(''); setError(''); setOpen(true) } }],
    }, { label: 'Xem trước', actions: [{ label: 'Về trang chủ', href: '/', internal: true }] }]} />
    {open && !principal && <Modal open title="Đăng nhập bằng tài khoản thử" okText="Đăng nhập" cancelText="Hủy"
      okButtonProps={{ disabled: !accounts.some(row => row.id === accountId) }}
      onCancel={() => setOpen(false)} onOk={() => {
        if (onLogin(accountId)) setOpen(false)
        else setError('Tài khoản không còn khả dụng.')
      }}>
      {error && <Alert type="error" title={error} />}
      <SelectField label="Tài khoản thử" value={accountId} onChange={event => { setAccountId(event.target.value); setError('') }}>
        <option value="">Chọn tài khoản</option>
        {accounts.map(row => <option key={row.id} value={row.id}>
          {roles[row.role]} · {accountIdentity(data, row).name} ({row.username})
        </option>)}
      </SelectField>
      <p>Giáo viên và học sinh cần tài khoản đang hoạt động, đã liên kết hồ sơ. Admin có thể cấp tài khoản trong mục Tài khoản hoặc bổ sung tài khoản mẫu từ Resource Hub.</p>
    </Modal>}
  </main>
}
