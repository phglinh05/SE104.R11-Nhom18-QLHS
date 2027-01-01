import { useState } from 'react'
import { Alert, Button, Checkbox, Modal, Typography } from 'antd'
import { apiMessage, http } from '../../../api/http.js'
import { feId } from './serverAcademicData.js'
import shared from './Academics.module.css'
import styles from './SystemAdministration.module.css'

// Cấp hoặc đặt lại mật khẩu: máy chủ sinh mật khẩu và chỉ trả về một lần nên hiện ngay để Admin chuyển cho người dùng.
export function PasswordIssue({ account, dto, reload, onClose }) {
  const [unlock, setUnlock] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [issued, setIssued] = useState(null)
  const server = dto.accounts.find(row => feId('account', row.id) === account.id)

  async function issue() {
    if (busy || !server) return
    setBusy(true)
    setError('')
    try {
      const { data } = await http.post('/accounts/' + server.id + '/password', { version: server.version, unlock: account.locked && unlock })
      setIssued(data)
    } catch (problem) {
      setError(apiMessage(problem))
    }
    await reload()
    setBusy(false)
  }

  return (
    <Modal open title={(account.locked ? 'Cấp / đặt lại mật khẩu cho ' : 'Đặt lại mật khẩu cho ') + account.username}
      onCancel={() => { if (!busy) onClose() }} mask={{ closable: false }}
      footer={issued ? <Button type="primary" onClick={onClose}>Đã sao chép mật khẩu</Button> : <>
        <Button disabled={busy} onClick={onClose}>Hủy</Button>
        <Button type="primary" loading={busy} disabled={!server} onClick={() => void issue()}>Tạo mật khẩu mới</Button></>}>
      <div className={shared.workspace}>
        {error && <Alert type="error" showIcon title={error} />}
        {issued ? <>
          <dl className={styles.facts}>
            <div><dt>Tên đăng nhập</dt><dd>{issued.username}</dd></div>
            <div><dt>Mật khẩu</dt><dd><Typography.Text code copyable>{issued.password}</Typography.Text></dd></div>
          </dl>
          {issued.locked && <p>Tài khoản vẫn đang khóa, cần mở khóa mới đăng nhập được.</p>}
        </> : <>
          <p>Hệ thống tạo mật khẩu ngẫu nhiên. Mật khẩu cũ và các phiên đang đăng nhập của tài khoản hết hiệu lực.</p>
          {account.locked && <Checkbox checked={unlock} onChange={event => setUnlock(event.target.checked)}>Mở khóa tài khoản luôn</Checkbox>}
        </>}
      </div>
    </Modal>
  )
}
