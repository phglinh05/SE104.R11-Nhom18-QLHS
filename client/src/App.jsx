import { lazy, Suspense, useRef, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/public/LandingPage.jsx'

const AuthModal = lazy(() => import('./components/auth/AuthModal.jsx'))

const ComponentGallery = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/ComponentGallery.jsx'))
  : null

const DevWorkspaceRoutes = import.meta.env.DEV
  ? lazy(() => import('./pages/dev/DevWorkspaceRoutes.jsx'))
  : null

function PublicHome() {
  const [authOpen, setAuthOpen] = useState(null)
  const authTrigger = useRef(null)

  return (
    <>
      <LandingPage inert={authOpen === true} onOpenAuth={trigger => {
        authTrigger.current = trigger
        setAuthOpen(true)
      }} />
      {authOpen !== null && (
        <Suspense fallback={null}>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)}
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
      {import.meta.env.DEV && (
        <>
          <Route
            path="/dev/components"
            element={<Suspense fallback={<div role="status">Đang tải…</div>}><ComponentGallery /></Suspense>}
          />
          <Route
            path="/dev/*"
            element={<Suspense fallback={<div role="status">Đang tải…</div>}><DevWorkspaceRoutes /></Suspense>}
          />
        </>
      )}
      <Route path="*" element={
        <main style={{ padding: 'var(--space-32)' }}>
          <h1>Không tìm thấy trang</h1>
          <Link to="/">Về trang chủ</Link>
        </main>
      } />
    </Routes>
  )
}
