export const reportColumns = ['STT', 'Lớp', 'Sĩ số', 'Số lượng đạt', 'Tỉ lệ đạt']
export const reportTitle = report => report.type === 'subject' ? 'Tổng kết môn' : 'Tổng kết học kỳ'
const formatRate = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 })

export function reportTableRows(report) {
  return report.rows.map((row, index) => [index + 1, row.name ?? row.label, row.size, row.pass,
    row.size ? formatRate.format(row.pass / row.size) : '—'])
}

export function missingReportScores(report) {
  return report.rows.reduce((sum, row) => sum + (row.missing ?? 0), 0)
}
