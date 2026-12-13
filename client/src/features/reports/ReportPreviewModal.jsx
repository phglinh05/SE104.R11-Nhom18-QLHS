import { useEffect, useState } from 'react'
import { Alert, Button, Modal, Spin } from 'antd'
import { reportPdfFilename } from './adminReportFilename.js'
import styles from './ReportPreviewModal.module.css'

export default function ReportPreviewModal({ report, reports, onClose, createDocument }) {
  const [document, setDocument] = useState(null)

  useEffect(() => {
    if (!report) return
    let active = true
    let previewUrls = []
    let pdfUrl
    createDocument(report).then(result => {
      if (!active) return
      previewUrls = result.previews.map(preview => URL.createObjectURL(preview))
      pdfUrl = URL.createObjectURL(result.pdf)
      setDocument({ report, previewUrls, pdfUrl })
    }).catch(() => {
      if (active) setDocument({ report, error: true })
    })
    return () => {
      active = false
      previewUrls.forEach(url => URL.revokeObjectURL(url))
      if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    }
  }, [report, createDocument])

  const current = report && document?.report === report ? document : null
  return (
    <Modal
      open={Boolean(report)}
      onCancel={onClose}
      centered
      width={1080}
      title={report?.name}
      closable={{ 'aria-label': 'Đóng bản xem trước' }}
      classNames={{ container: styles.pdfContainer, body: styles.pdfBody }}
      footer={[
        <Button key="close" onClick={onClose}>Đóng</Button>,
        <Button key="download" type="primary" disabled={!current?.pdfUrl}
          href={current?.pdfUrl} download={report ? reportPdfFilename(report, reports) : undefined}>Tải PDF</Button>,
      ]}
    >
      {current?.previewUrls
        ? current.previewUrls.map((url, index) => <img key={url} className={styles.pdfPage} src={url} width="595" height="842" alt={`${report.name} · Trang ${index + 1}`} />)
        : current?.error
          ? <Alert type="error" showIcon title="Không thể tạo bản xem trước PDF." />
          : <Spin description="Đang tạo bản xem trước…" spinning={Boolean(report)}><div className={styles.pdfLoading} /></Spin>}
    </Modal>
  )
}
