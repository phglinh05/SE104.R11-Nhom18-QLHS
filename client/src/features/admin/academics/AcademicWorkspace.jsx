import { useState } from 'react'
import { Alert, Button } from 'antd'
import { useLocation } from 'react-router-dom'
import { readAcademicData } from './academicData.js'
import { useAcademicSnapshot, writeAcademicSnapshot } from './useAcademicSnapshot.js'
import { Students } from './Students.jsx'
import { Classes } from './Classes.jsx'
import { Faculty } from './Faculty.jsx'
import { Subjects } from './Subjects.jsx'
import { Gradebook } from './Gradebook.jsx'
import { Reports } from './Reports.jsx'
import { Regulations } from './Regulations.jsx'
import { Accounts } from './Accounts.jsx'
import { canManageSystem } from './accountData.js'
import { Heading } from './academicUi.jsx'
import styles from './Academics.module.css'

const modules = { students: Students, classes: Classes, teachers: Faculty, subjects: Subjects, grades: Gradebook, reports: Reports, regulations: Regulations, accounts: Accounts }

export default function AcademicWorkspace({ route, role }) {
  const location = useLocation()
  const [{ data, loadError }, setSnapshot] = useAcademicSnapshot()
  const [error, setError] = useState('')
  const Workspace = modules[route.menu]
  const system = route.menu === 'regulations' || route.menu === 'accounts'
  if (system && !canManageSystem(role)) return <Alert type="error" showIcon title="Không có quyền truy cập trang này." />

  function save(update, onError) {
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

  return <div className={styles.workspace}>
    {error && <Alert type="error" showIcon closable title={error} onClose={() => setError('')} />}
    {loadError ? (
      <><Heading title={route.title} />
        <Alert type="error" showIcon title={route.menu === 'students' ? 'Không đọc được hồ sơ học sinh đã lưu' : 'Không đọc được dữ liệu đã lưu'}
          action={<Button onClick={() => setSnapshot(readAcademicData())}>Thử lại</Button>} /></>
    ) : (
      <Workspace key={location.pathname + location.search} route={route.key} role={role} data={data} save={save}
        query={new URLSearchParams(location.search)} />
    )}
  </div>
}
