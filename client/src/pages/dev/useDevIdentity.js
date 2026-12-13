import { useEffect, useState } from 'react'
import { accountIdentity, accountProfile, accountsOf } from '../../features/admin/academics/accountData.js'
import { readAcademicData } from '../../features/admin/academics/academicData.js'
import { useAcademicSnapshot, writeAcademicSnapshot } from '../../features/admin/academics/useAcademicSnapshot.js'

const sessionKey = 'ts-sis-dev-session'

export function eligibleAccounts(data) {
  return accountsOf(data).filter(account => !account.locked && (
    account.role === 'ADMIN' ? !account.profileId :
      Boolean(accountProfile(data, account.role, account.profileId))
  ))
}

export function sessionIdentity(data, session) {
  const account = eligibleAccounts(data).find(row => row.id === session?.accountId)
  if (!account || account.role !== session.role || account.profileId !== session.profileId) return null
  return { account, profile: accountProfile(data, account.role, account.profileId), name: accountIdentity(data, account).name }
}

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey))
  } catch {
    return null
  }
}

export function useDevIdentity() {
  const [session, setSession] = useState(readSession)
  const [snapshot, setSnapshot] = useAcademicSnapshot()
  const principal = snapshot.loadError ? null : sessionIdentity(snapshot.data, session)
  if (session && !snapshot.loadError && !principal) setSession(null)

  useEffect(() => {
    if (!session) sessionStorage.removeItem(sessionKey)
  }, [session])

  function login(accountId) {
    const latest = readAcademicData()
    if (session || latest.loadError) return null
    const account = eligibleAccounts(latest.data).find(row => row.id === accountId)
    if (!account) return null
    const next = { accountId: account.id, role: account.role, profileId: account.profileId }
    sessionStorage.setItem(sessionKey, JSON.stringify(next))
    setSnapshot(latest)
    setSession(next)
    return account.role
  }

  function logout() {
    if (!window.dispatchEvent(new Event('workspace-identity-change', { cancelable: true }))) return false
    sessionStorage.removeItem(sessionKey)
    setSnapshot(readAcademicData())
    setSession(null)
    return true
  }

  function save(update) {
    const latest = readAcademicData()
    if (latest.loadError) throw new Error('Không đọc được dữ liệu đã lưu.')
    if (!sessionIdentity(latest.data, session)) throw new Error('Tài khoản hiện tại không còn khả dụng.')
    const data = update(latest.data)
    writeAcademicSnapshot(data)
    return true
  }

  return { ...snapshot, principal, profile: principal?.profile, login, logout, save, refresh: () => setSnapshot(readAcademicData()) }
}
