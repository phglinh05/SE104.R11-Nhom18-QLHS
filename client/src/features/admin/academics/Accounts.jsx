import { useState } from 'react'
import { Button, Input, message, Popconfirm } from 'antd'
import { AcademicLedger, AcademicLink, AcademicToolbar, FieldFeedback, Heading, SearchField, SelectField } from './academicUi.jsx'
import { accountErrors, accountIdentity, accountProfile, accountsOf, roles, saveAccount, setAccountLocked } from './accountData.js'
import { newId, normalize } from './academicData.js'
import { PasswordIssue } from './PasswordIssue.jsx'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import shared from './Academics.module.css'
import styles from './SystemAdministration.module.css'

const blank = { username: '', name: '', email: '', role: 'TEACHER', profileId: '' }

function AccountForm({ data, account, save, role, onClose, live }) {
  const initial = account ?? blank
  const [draft, setDraft] = useState(initial)
  const [attempted, setAttempted] = useState(false)
  const [submit, saving] = useSaving(save)
  const dirty = Object.keys(blank).some(key => draft[key] !== initial[key])
  const { confirmLeave } = useUnsavedChanges(dirty, 'Tài khoản có thay đổi chưa lưu. Rời biểu mẫu?')
  const managed = live && !account
  const editableEmail = Boolean(live && account?.email?.endsWith('@tssis.edu.vn'))
  const username = draft.username.trim()
  const generatedEmail = /^[a-z0-9][a-z0-9._-]{0,63}$/i.test(username) ? username.toLowerCase() + '@tssis.edu.vn' : ''
  const input = managed ? { ...draft, email: generatedEmail } : draft
  const validate = () => ({
    ...accountErrors(data, input),
    ...((managed || editableEmail) && !generatedEmail ? { username: 'Dùng chữ cái không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.' } : {}),
    ...(editableEmail && !/^[a-z0-9][a-z0-9._-]*@tssis\.edu\.vn$/i.test(input.email.trim())
      ? { email: 'Nhập địa chỉ thuộc tên miền @tssis.edu.vn.' } : {}),
  })
  const errors = attempted ? validate() : {}
  const profile = accountProfile(data, draft.role, draft.profileId)
  const profiles = (draft.role === 'TEACHER' ? data.teachers : data.students).filter(row =>
    !accountsOf(data).some(existing => existing.role === draft.role && existing.profileId === row.id))

  function field(key, label, type = 'text') {
    return <label className={shared.field}>{label}
      <Input type={type} value={draft[key]} status={errors[key] ? 'error' : undefined}
        aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? 'account-' + key : undefined}
        onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
      <FieldFeedback id={'account-' + key} error={errors[key]} />
    </label>
  }
  return <form className={styles.accountForm} noValidate onSubmit={async event => {
    event.preventDefault()
    setAttempted(true)
    if (Object.keys(validate()).length) return
    const id = account?.id ?? newId('TK')
    if (await submit(current => saveAccount(current, { ...input, id }, role))) onClose(id, true)
  }}>
    <h2>{account ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản'}</h2>
    <div className={styles.accountFields}>
      {field('username', 'Tên đăng nhập')}
      {account ? <label className={shared.field}>Vai trò<Input readOnly value={roles[account.role]} /></label> :
      <SelectField label="Vai trò" reserveFeedback value={draft.role}
        onChange={event => setDraft({ ...draft, role: event.target.value, profileId: '' })}>
        {Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </SelectField>}
      {draft.role === 'ADMIN' ? <>
        {field('name', 'Họ và tên')}{!managed && field('email', 'Email tài khoản', 'email')}
      </> : <>
        {account ? <label className={shared.field}>Hồ sơ liên kết
          <Input readOnly value={profile ? profile.name + ' · ' + profile.id : account.profileId} />
        </label> : <SelectField label="Hồ sơ liên kết" value={draft.profileId} reserveFeedback error={errors.profileId}
          onChange={event => setDraft({ ...draft, profileId: event.target.value })}>
          <option value="">Chọn hồ sơ</option>{profiles.map(row => <option key={row.id} value={row.id}>{row.name} · {row.id}</option>)}
        </SelectField>}
        {editableEmail && field('email', 'Email tài khoản', 'email')}
        {!managed && !editableEmail && <label className={shared.field}>Email (cá nhân)
          <Input readOnly value={profile?.email ?? ''} placeholder="Hiển thị sau khi chọn hồ sơ"
            aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'account-email' : undefined} />
          <FieldFeedback id="account-email" error={errors.email} />
        </label>}
      </>}
      {managed && <div className={shared.field}>
        <span>Email tài khoản</span>
        <span>{generatedEmail || 'Tự tạo khi tên đăng nhập hợp lệ.'}</span>
        <FieldFeedback id="account-email" error={errors.email} />
      </div>}
    </div>
    <div className={shared.actions}><Button type="primary" htmlType="submit" loading={saving} disabled={Boolean(account && !dirty)}>Lưu tài khoản</Button>
      <Button onClick={() => confirmLeave(() => onClose(account?.id))}>Hủy</Button></div>
  </form>
}

export function Accounts({ data, save, role, dto, reload, accountId }) {
  const accounts = accountsOf(data)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const [viewId, setViewId] = useState('')
  const [editor, setEditor] = useState(null)
  const [passwordTargetId, setPasswordTargetId] = useState('')
  const [toast, toastContext] = message.useMessage()
  const selected = accounts.find(row => row.id === viewId)
  const passwordTarget = accounts.find(row => row.id === passwordTargetId)
  const rows = accounts.map(row => {
    const identity = accountIdentity(data, row)
    return { ...row, name: identity.name, email: dto ? row.email : identity.email }
  })
    .filter(row => (!roleFilter || row.role === roleFilter) && (!stateFilter || row.locked === (stateFilter === 'locked')) &&
      normalize(row.name + ' ' + row.username + ' ' + row.email).includes(normalize(search)))

  function finish(id, saved = false) {
    if (saved && editor === 'new' && dto) setPasswordTargetId(id)
    setEditor(null)
    if (id) setViewId(id)
    if (saved) toast.success('Đã lưu tài khoản.')
  }

  function passwordAction(account, type = 'default') {
    if (!dto || account.id === accountId) return null
    return <Button type={type} disabled={editor !== null} onClick={() => setPasswordTargetId(account.id)}>
      {account.locked ? 'Cấp / đặt lại mật khẩu' : 'Đặt lại mật khẩu'}
    </Button>
  }

  return <>
    <Heading title="Tài khoản" actions={editor === null && <Button type="primary" onClick={() => setEditor('new')}>Thêm tài khoản</Button>} />
    {toastContext}
    {dto && passwordTarget && <PasswordIssue key={passwordTarget.id} account={passwordTarget} dto={dto}
      reload={reload} onClose={() => setPasswordTargetId('')} />}
    {editor !== null ? <AccountForm key={editor} data={data} account={accounts.find(row => row.id === editor)} live={Boolean(dto)}
      save={save} role={role} onClose={finish} /> : selected && <section className={styles.accountForm} aria-label="Chi tiết tài khoản">
      <h2>{accountIdentity(data, selected).name}</h2>
      <dl className={styles.facts}>
        <div><dt>Tên đăng nhập</dt><dd>{selected.username}</dd></div>
        <div><dt>Email tài khoản</dt><dd>{selected.email || '—'}</dd></div>
        <div><dt>Vai trò</dt><dd>{roles[selected.role]}</dd></div>
        <div><dt>Trạng thái</dt><dd>{selected.locked ? 'Đã khóa' : 'Hoạt động'}</dd></div>
        {selected.profileId && <div><dt>Hồ sơ liên kết</dt><dd>{selected.role === 'TEACHER'
          ? <AcademicLink to="teachers" query={{ teacherId: selected.profileId }}>{selected.profileId}</AcademicLink>
          : <AcademicLink to="studentDetail" id={selected.profileId}>{selected.profileId}</AcademicLink>}</dd></div>}
      </dl>
      <div className={shared.actions}><Button onClick={() => setEditor(selected.id)}>Chỉnh sửa</Button>
        {passwordAction(selected)}
        <Button type="text" onClick={() => setViewId('')}>Đóng chi tiết</Button></div>
    </section>}
    <section className={shared.dataSurface}>
      <AcademicToolbar actions={<span>{rows.length} tài khoản</span>}>
        <SearchField label="Tìm tài khoản" placeholder="Tên, tên đăng nhập hoặc email" value={search} onChange={event => setSearch(event.target.value)} />
        <SelectField label="Vai trò" value={roleFilter} onChange={event => setRoleFilter(event.target.value)}>
          <option value="">Tất cả</option>{Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </SelectField>
        <SelectField label="Trạng thái" value={stateFilter} onChange={event => setStateFilter(event.target.value)}>
          <option value="">Tất cả</option><option value="active">Hoạt động</option><option value="locked">Đã khóa</option>
        </SelectField>
      </AcademicToolbar>
      <AcademicLedger rowKey="id" dataSource={rows} emptyText="Không tìm thấy tài khoản phù hợp với bộ lọc"
        scroll={{ x: dto ? 1000 : 820 }} pagination={{ pageSize: 10, hideOnSinglePage: true }}
        columns={[
          { title: 'Họ và tên', className: shared.recordName, sorter: (a, b) => a.name.localeCompare(b.name, 'vi'),
            render: (_, row) => <Button className={styles.recordButton} type="link" disabled={editor !== null} onClick={() => setViewId(row.id)}>{row.name}</Button> },
          { title: 'Tên đăng nhập', dataIndex: 'username', sorter: (a, b) => a.username.localeCompare(b.username, 'vi') },
          { title: 'Email tài khoản', render: (_, row) => row.email || '—' },
          { title: 'Vai trò', width: 108, render: (_, row) => roles[row.role] },
          { title: 'Hồ sơ', width: 88, render: (_, row) => row.profileId || '—' },
          { title: 'Trạng thái', render: (_, row) => row.locked ? 'Đã khóa' : 'Hoạt động' },
          { title: 'Thao tác', render: (_, row) => <div className={shared.actions}>
            {passwordAction(row, 'link')}
            <Popconfirm title={row.locked ? 'Mở khóa tài khoản?' : 'Khóa tài khoản?'}
            onConfirm={async () => {
              if (await save(current => setAccountLocked(current, row.id, !row.locked, role))) {
                toast.success(row.locked ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.')
              }
            }}><Button type="link" disabled={editor !== null}>{row.locked ? 'Mở khóa' : 'Khóa'}</Button></Popconfirm>
          </div> },
        ]} />
    </section>
  </>
}
