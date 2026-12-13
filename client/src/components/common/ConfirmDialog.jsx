import { Modal } from 'antd'

export function ConfirmDialog({
  open, title, description, onConfirm, onCancel,
  confirmText = 'Xác nhận', cancelText = 'Hủy',
  confirming = false, danger = false,
}) {
  return (
    <Modal
      open={open}
      title={title}
      width="var(--modal-width-default)"
      onOk={onConfirm}
      onCancel={confirming ? undefined : onCancel}
      okText={confirmText}
      cancelText={cancelText}
      confirmLoading={confirming}
      okButtonProps={{ danger }}
      cancelButtonProps={{ disabled: confirming }}
      closable={!confirming}
      keyboard={!confirming}
      mask={{ closable: false }}
    >
      {description}
    </Modal>
  )
}
