function safeToken(value) {
  return String(value ?? '').replace(/[đĐ]/g, char => char === 'đ' ? 'd' : 'D')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z\d]+/gi, ' ').trim().split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
}

function reportFileParts(report) {
  // Keep the saved calendar date, independent of the browser time zone.
  const [, year, month, day, hours, minutes, seconds] =
    String(report.ThoiDiemLap ?? report.createdAt ?? report.date).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}):(\d{2}))?/) ?? []
  const date = year ? `${day}-${month}-${year}` : 'ChuaCoNgayLap'
  const subject = safeToken(report.subjectName ?? report.name?.replace(/^Tổng kết môn\s*/iu, ''))
  const type = report.subjectId || report.type === 'subject' ? `BaoCaoTongKetMon_${subject || 'MonHoc'}` : 'BaoCaoTongKetHocKy'
  const name = report.documentTitle ? 'KetQuaHocTap_' + (subject || safeToken(report.rows[0]?.name)) : type
  return { base: `${name}_HK${safeToken(report.semester)}_${date}`, time: hours ? `${hours}-${minutes}-${seconds}` : '' }
}

export function reportPdfFilename(report, reports = []) {
  const { base, time } = reportFileParts(report)
  const matches = reports.filter(item => reportFileParts(item).base.toLowerCase() === base.toLowerCase())
  if (matches.length < 2) return `${base}.pdf`

  const hasUniqueTime = time && matches.filter(item => reportFileParts(item).time === time).length === 1
  const id = String(report.id ?? report.key ?? '').replace(/[^a-z\d_-]/gi, '')
  return `${base}_${hasUniqueTime ? time : id || matches.indexOf(report) + 1}.pdf`
}
