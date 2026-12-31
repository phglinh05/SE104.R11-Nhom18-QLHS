import { semesterLabel } from './adminDashboardData.js'
import { brand, brandAsset, productName } from '../../../config/brand.js'
import { missingReportScores, reportColumns, reportTableRows, reportTitle } from '../../reports/reportPresentation.js'

const pdfWidth = 595.28
const pdfHeight = 841.89
const ink = '#101828'
const navy = '#102a46'
const rowsPerPage = 17

export async function createReportDocument(report) {
  const date = (report.createdAt ?? report.date).slice(0, 10).split('-').reverse().join('/')
  return renderDocument({
    title: report.documentTitle ?? reportTitle(report),
    context: [report.subjectName, semesterLabel(Number(report.term ?? report.semester)), 'Ngày lập ' + date].filter(Boolean).join(' · '),
    scope: report.scopeLabel ?? (report.level ? 'Khối ' + report.level : 'Toàn trường'),
    columns: reportColumns, rows: reportTableRows(report),
    missing: missingReportScores(report),
  })
}

export function createClassRosterDocument({ name, students, term, year }) {
  return renderDocument({
    title: 'Danh sách lớp ' + name,
    context: [term && semesterLabel(Number(term)), year && 'Năm học ' + year].filter(Boolean).join(' · '),
    scope: 'Sĩ số: ' + students.length,
    columns: ['STT', 'Mã học sinh', 'Họ và tên'],
    rows: students.map((student, index) => [index + 1, student.id, student.name]),
    roster: true,
  })
}

async function renderDocument({ title, context, scope, columns, rows, missing, roster }) {
  const emblem = new Image()
  emblem.src = brandAsset(brand.emblem)
  await Promise.all([
    document.fonts.load('400 14px "Source Sans 3"'),
    document.fonts.load('600 14px "Source Sans 3"'),
    emblem.decode(),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(pdfWidth * 3)
  canvas.height = Math.round(pdfHeight * 3)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / pdfWidth, canvas.height / pdfHeight)

  function text(value, x, y, size = 12, weight = 400, color = ink, align = 'left', maxWidth) {
    ctx.fillStyle = color
    ctx.font = weight + ' ' + size + 'px "Source Sans 3", sans-serif'
    ctx.textAlign = align
    if (maxWidth) ctx.fillText(String(value), x, y, maxWidth)
    else ctx.fillText(String(value), x, y)
  }

  const pages = Math.max(1, Math.ceil(rows.length / rowsPerPage))
  const previews = []
  const left = 44
  const right = pdfWidth - left

  for (let page = 0; page < pages; page++) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, pdfWidth, pdfHeight)
    ctx.drawImage(emblem, left, 33, 31, 31)
    text(brand.schoolName.toLocaleUpperCase('vi'), left + 39, 54, 13, 600, navy)
    text(productName, right, 54, 13, 600, navy, 'right')
    ctx.fillStyle = '#d8b56d'
    ctx.fillRect(left, 69, right - left, 1)
    text(title, left, 108, 26, 600, navy, 'left', right - left)
    text(context, left, 134, 12, 400, ink, 'left', right - left)
    text(scope, left, 153)
    const positions = roster ? [left + 10, left + 66, left + 174] : [left + 10, left + 72, left + 260, left + 380, right - 10]
    const baseline = 193
    const rowHeight = 29
    ctx.fillStyle = '#e8eff6'
    ctx.fillRect(left, baseline - 19, right - left, rowHeight)
    columns.forEach((value, i) => text(value, positions[i], baseline, 12, 600, navy, roster || i < 2 ? 'left' : 'right'))
    rows.slice(page * rowsPerPage, (page + 1) * rowsPerPage).forEach((row, i) => {
      const y = baseline + (i + 1) * rowHeight
      ctx.fillStyle = '#e4e7ec'
      ctx.fillRect(left, y - 19, right - left, 1)
      row.forEach((value, col) => text(value, positions[col], y, 12, 400, ink, roster || col < 2 ? 'left' : 'right',
        roster ? [48, 100, right - positions[2] - 10][col] : col === 1 ? 145 : undefined))
    })
    if (!roster) text('Tỉ lệ đạt tính trên sĩ số từng lớp.', left, 731, 11)
    if (roster && !rows.length) text('Chưa có học sinh trong lớp.', left + 10, 225)
    if (missing) text(missing + ' lượt học sinh chưa đủ điểm trong phạm vi báo cáo.', left, 750, 11)
    text((page + 1) + ' / ' + pages, right, pdfHeight - 44, 10, 400, '#667085', 'right')
    const preview = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.96))
    if (!preview) throw new Error('Report image encoding failed')
    previews.push(preview)
  }
  const jpegPages = await Promise.all(previews.map(async preview => new Uint8Array(await preview.arrayBuffer())))
  return { previews, pdf: a4ImagePdf(jpegPages, canvas.width, canvas.height) }
}

function a4ImagePdf(pages, width, height) {
  const encoder = new TextEncoder()
  const chunks = []
  const offsets = [0]
  let length = 0
  function append(value) {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value
    chunks.push(bytes)
    length += bytes.length
  }
  function object(body, stream) {
    offsets.push(length)
    append(`${offsets.length - 1} 0 obj\n${body}`)
    if (stream) {
      append('\nstream\n')
      append(stream)
      append('\nendstream')
    }
    append('\nendobj\n')
  }

  append('%PDF-1.4\n')
  object('<< /Type /Catalog /Pages 2 0 R >>')
  object(`<< /Type /Pages /Kids [${pages.map((_, page) => (page * 3 + 3) + ' 0 R').join(' ')}] /Count ${pages.length} >>`)
  pages.forEach((jpeg, index) => {
    const page = index * 3 + 3
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfWidth} ${pdfHeight}] /Resources << /XObject << /Report ${page + 1} 0 R >> >> /Contents ${page + 2} 0 R >>`)
    object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg)
    const drawing = `q ${pdfWidth} 0 0 ${pdfHeight} 0 0 cm /Report Do Q`
    object(`<< /Length ${drawing.length} >>`, drawing)
  })
  const index = length
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  offsets.slice(1).forEach(offset => append(`${String(offset).padStart(10, '0')} 00000 n \n`))
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${index}\n%%EOF\n`)
  return new Blob(chunks, { type: 'application/pdf' })
}
