import { find } from './academicData.js'

export const roles = { ADMIN: 'Quản trị viên', TEACHER: 'Giáo viên', STUDENT: 'Học sinh' }
const initial = [{ id: 'TK-ADMIN', username: 'quantri', name: 'Quản trị viên', email: '', role: 'ADMIN', profileId: '', locked: false }]
export const accountsOf = data => data.accounts ?? initial
export const canManageSystem = role => role === 'ADMIN'
const identityKey = value => value.trim().toLowerCase()

export function accountProfile(data, role, id) {
  if (role === 'TEACHER') return find(data.teachers, id)
  if (role === 'STUDENT') return find(data.students, id)
  return undefined
}

export function accountIdentity(data, account) {
  const profile = accountProfile(data, account.role, account.profileId)
  return { name: profile?.name ?? account.name,
    email: account.email?.endsWith('@tssis.edu.vn') ? account.email : profile?.email ?? account.email }
}

export function accountErrors(data, input) {
  const errors = {}
  const other = accountsOf(data).filter(account => account.id !== input.id)
  const profile = accountProfile(data, input.role, input.profileId)
  const { name, email } = accountIdentity(data, input)
  if (!Object.hasOwn(roles, input.role)) errors.role = 'Chọn vai trò hợp lệ.'
  if (!input.username.trim() || /\s/u.test(input.username.trim())) errors.username = 'Nhập tên đăng nhập không có khoảng trắng.'
  else if (other.some(account => identityKey(account.username) === identityKey(input.username))) errors.username = 'Tên đăng nhập đã tồn tại.'
  if (input.role !== 'ADMIN' && !profile) errors.profileId = 'Chọn hồ sơ đúng vai trò.'
  if (input.role === 'ADMIN' && !name.trim()) errors.name = 'Nhập họ và tên.'
  if (!errors.profileId && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.trim())) errors.email = 'Email không hợp lệ.'
  else if (email && other.some(account => identityKey(accountIdentity(data, account).email) === identityKey(email))) errors.email = 'Email đã được dùng.'
  if (profile && other.some(account => account.role === input.role && account.profileId === input.profileId)) errors.profileId = 'Hồ sơ đã có tài khoản.'
  return errors
}

function persist(data, account) {
  const accounts = accountsOf(data)
  const updated = find(accounts, account.id) ? accounts.map(row => row.id === account.id ? account : row) : [...accounts, account]
  if (!updated.some(row => row.role === 'ADMIN' && !row.locked)) throw new Error('Phải giữ ít nhất một tài khoản quản trị đang hoạt động.')
  return { ...data, accounts: updated }
}

export function saveAccount(data, input, actorRole) {
  if (!canManageSystem(actorRole)) throw new Error('Không có quyền quản lý tài khoản.')
  const previous = find(accountsOf(data), input.id)
  if (previous && (previous.role !== input.role || previous.profileId !== input.profileId)) {
    throw new Error('Không thể đổi vai trò hoặc hồ sơ liên kết của tài khoản đã cấp.')
  }
  const [issue] = Object.values(accountErrors(data, input))
  if (issue) throw new Error(issue)
  const { name, email } = accountIdentity(data, input)
  return persist(data, {
    id: input.id, username: input.username.trim(), role: input.role,
    profileId: input.role === 'ADMIN' ? '' : input.profileId,
    name: name.trim(), email: email.trim(), locked: previous?.locked ?? false,
  })
}

export function setAccountLocked(data, id, locked, actorRole) {
  if (!canManageSystem(actorRole)) throw new Error('Không có quyền quản lý tài khoản.')
  const account = find(accountsOf(data), id)
  if (!account) throw new Error('Không tìm thấy tài khoản.')
  return persist(data, { ...account, locked })
}
