import { lazy, Suspense, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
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

  return (
    <>
      <LandingPage onOpenAuth={() => setAuthOpen(true)} />
      {authOpen !== null && (
        <Suspense fallback={null}>
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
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
      <Route path="*" element={null} />
    </Routes>
  )
}
