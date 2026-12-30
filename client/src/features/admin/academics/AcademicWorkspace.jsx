import { useState } from 'react'
import { Alert, Button } from 'antd'
import { useLocation } from 'react-router-dom'
import { readAcademicData } from './academicData.js'
import { useAcademicSnapshot, writeAcademicSnapshot } from './useAcademicSnapshot.js'
import { useServerAcademicData } from './useServerAcademicData.js'
import { useApiToken } from '../../../api/useApiToken.js'
import { login, logout } from '../../../api/http.js'
import AuthModal from '../../../components/auth/AuthModal.jsx'
import { Students } from './Students.jsx'
import { Classes } from './Classes.jsx'
import { Faculty } from './Faculty.jsx'
import { Subjects } from './Subjects.jsx'
import { Gradebook } from './Gradebook.jsx'
import { Reports } from './Reports.jsx'
import { Regulations } from './Regulations.jsx'
import { Accounts } from './Accounts.jsx'
import { canManageSystem } from './accountData.js'
import { YearField } from './YearField.jsx'
import { Heading } from './academicUi.jsx'
import styles from './Academics.module.css'

const modules = { students: Students, classes: Classes, teachers: Faculty, subjects: Subjects, grades: Gradebook, reports: Reports, regulations: Regulations, accounts: Accounts }

// Khi đã đăng nhập máy chủ (có token), các màn Admin đọc/ghi MySQL qua API.
// Chưa đăng nhập thì giữ chế độ demo lưu trong trình duyệt như trước.
function ServerConnection({ connected, remote }) {
  const [open, setOpen] = useState(false)
  if (connected) {
    return <Alert type="success" showIcon title="Đang dùng dữ liệu từ máy chủ (MySQL)."
      action={<div className={styles.actions}><YearField remote={remote} />
        <Button size="small" onClick={() => void logout()}>Ngắt kết nối</Button></div>} />
  }
  return <>
    <Alert type="info" showIcon title="Đang dùng dữ liệu demo lưu trong trình duyệt."
      action={<Button size="small" onClick={() => setOpen(true)}>Đăng nhập máy chủ</Button>} />
    <AuthModal open={open} onClose={() => setOpen(false)} authenticate={async values => {
      const user = await login(values)
      if (user.role !== 'ADMIN') {
        await logout()
        throw Object.assign(new Error('Chỉ tài khoản quản trị dùng được các màn này.'), { status: 403 })
      }
      setOpen(false)
    }} />
  </>
}

export default function AcademicWorkspace({ route, role }) {
  const location = useLocation()
  const token = useApiToken()
  const remote = useServerAcademicData(Boolean(token))
  const [{ data: localData, loadError }, setSnapshot] = useAcademicSnapshot()
  const [error, setError] = useState('')
  const Workspace = modules[route.menu]
  const system = route.menu === 'regulations' || route.menu === 'accounts'
  if (system && !canManageSystem(role)) return <Alert type="error" showIcon title="Không có quyền truy cập trang này." />

  function saveLocal(update, onError) {
    try {
      const stored = readAcademicData()
      if (stored.loadError) throw new Error('Không đọc được dữ liệu đã lưu.')
      const next = update(stored.data)
      writeAcademicSnapshot(next)
      setError('')
      return true
    } catch (problem) {
      if (onError) onError(problem.message)
      else setError(problem.message)
      return false
    }
  }

  function saveRemote(update, onError) {
    setError('')
    return remote.save(update, onError, setError)
  }

  const workspace = (data, save) => <Workspace key={location.pathname + location.search + (token ? '#' + remote.dto?.year.id : '')} route={route.key} role={role}
    year={token ? remote.dto?.year : undefined} reload={remote.reload}
    data={data} save={save} query={new URLSearchParams(location.search)} />

  function content() {
    if (token) {
      if (remote.data) return workspace(remote.data, saveRemote)
      if (remote.status === 'loading') return <><Heading title={route.title} /><Alert type="info" showIcon title="Đang tải dữ liệu từ máy chủ…" /></>
      return <><Heading title={route.title} />
        <Alert type="error" showIcon title={remote.error ?? 'Không tải được dữ liệu từ máy chủ.'}
          action={<Button onClick={() => void remote.reload()}>Thử lại</Button>} /></>
    }
    if (loadError) {
      return <><Heading title={route.title} />
        <Alert type="error" showIcon title={route.menu === 'students' ? 'Không đọc được hồ sơ học sinh đã lưu' : 'Không đọc được dữ liệu đã lưu'}
          action={<Button onClick={() => setSnapshot(readAcademicData())}>Thử lại</Button>} /></>
    }
    return workspace(localData, saveLocal)
  }

  return <div className={styles.workspace}>
    <ServerConnection connected={Boolean(token)} remote={remote} />
    {error && <Alert type="error" showIcon closable title={error} onClose={() => setError('')} />}
    {content()}
  </div>
}
