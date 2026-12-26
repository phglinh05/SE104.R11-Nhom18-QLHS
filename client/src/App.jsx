import { lazy, Suspense, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import LandingPage from './pages/public/LandingPage.jsx'
import { login } from './api/http.js'
import { takeSessionExpired } from './api/session.js'
import { workspacePath } from './routes/workspaceRoutes.js'

const AuthModal = lazy(() => import('./components/auth/AuthModal.jsx'))

const ComponentGallery = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/ComponentGallery.jsx'))
  : null

const DevWorkspaceRoutes = lazy(() => import('./pages/dev/DevWorkspaceRoutes.jsx'))
const workspaceRoles = ['admin', 'teacher', 'student']
const loading = <div role="status">Đang tải…</div>

function NotFoundPage() {
  return <main style={{ padding: 'var(--space-32)' }}>
    <h1>Không tìm thấy trang</h1>
    <Link to="/">Về trang chủ</Link>
  </main>
}

// Bản build: /admin, /teacher, /student vào workspace theo phiên đăng nhập thật, đường dẫn khác báo không tìm thấy.
function ProductionWorkspace() {
  const { pathname } = useLocation()
  if (!workspaceRoles.includes(pathname.split('/')[1])) return <NotFoundPage />
  return <Suspense fallback={loading}><DevWorkspaceRoutes /></Suspense>
}

function PublicHome() {
  const location = useLocation()
  const navigate = useNavigate()
  const [sessionError] = useState(() => (takeSessionExpired() || location.state?.sessionError ? 'SESSION_EXPIRED' : undefined))
  const [authOpen, setAuthOpen] = useState(sessionError ? true : null)
  const authTrigger = useRef(null)

  // Đăng nhập bằng tài khoản thật rồi vào đúng khu làm việc theo vai trò.
  async function authenticate(values) {
    const user = await login(values)
    navigate(workspacePath(user.role, 'dashboard', { dev: import.meta.env.DEV }), { replace: true })
  }

  return (
    <>
      <LandingPage inert={authOpen === true} onOpenAuth={trigger => {
        authTrigger.current = trigger
        setAuthOpen(true)
      }} />
      {authOpen !== null && (
        <Suspense fallback={null}>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} authenticate={authenticate} sessionError={sessionError}
            afterClose={() => authTrigger.current?.focus({ preventScroll: true })} />
        </Suspense>
      )}
    </>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicHome />} />
      {import.meta.env.DEV ? (
        <>
          <Route
            path="/dev/components"
            element={<Suspense fallback={loading}><ComponentGallery /></Suspense>}
          />
          <Route
            path="/dev/*"
            element={<Suspense fallback={loading}><DevWorkspaceRoutes /></Suspense>}
          />
          <Route path="*" element={<NotFoundPage />} />
        </>
      ) : <Route path="*" element={<ProductionWorkspace />} />}
    </Routes>
  )
}
