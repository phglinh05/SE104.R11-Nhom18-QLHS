import { useId } from 'react'
import { Link } from 'react-router-dom'
import { Button, Empty, Input, Table } from 'antd'
import { OutlineIcon } from '../../../components/common/OutlineIcon.jsx'
import { brand, brandAsset, productName } from '../../../config/brand.js'
import navigation from '../../../styles/navigation.module.css'
import { devWorkspacePath } from '../../../routes/workspaceRoutes.js'
import styles from './Academics.module.css'
import { semesters } from './academicData.js'

export function AcademicLink({ to, id, query, children, primary = false, current }) {
  return <Link className={primary ? styles.primaryLink : navigation.item} aria-current={current}
    to={devWorkspacePath('ADMIN', to, { params: { id }, query })}>{children}</Link>
}

export function Heading({ title, children, actions, record = false }) {
  return <header className={record ? styles.recordHeading : styles.heading}>
    <div><h1>{title}</h1>{children}</div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </header>
}

export function AcademicToolbar({ children, actions, align = 'bottom' }) {
  return <div className={align === 'center' ? `${styles.dataToolbar} ${styles.centeredToolbar}` : styles.dataToolbar}>
    <div className={styles.toolbar}>{children}</div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </div>
}

function SearchGlyph() {
  return <OutlineIcon path="M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0" size={15} />
}

export function SearchField({ label, ...props }) {
  return <label className={`${styles.field} ${styles.searchField}`}><span>{label}</span>
    <Input prefix={<SearchGlyph />} {...props} />
  </label>
}

export function AcademicLedger({ directory, emptyText = 'Không có bản ghi phù hợp', locale, ...props }) {
  return <Table {...props} locale={{ emptyText, ...locale }}
    className={directory ? `${styles.ledger} ${styles.directoryLedger}` : styles.ledger} size="small" />
}

export function AcademicGrid({ label, children, className, style }) {
  return <div className={styles.tableScroll} role="region" aria-label={label} tabIndex={0}>
    <table className={className ? `${styles.grid} ${className}` : styles.grid} style={style}>{children}</table>
  </div>
}

export function FieldFeedback({ id, error }) {
  return <small id={id} className={styles.fieldFeedback} role={error ? 'alert' : undefined}>{error}</small>
}

export function SelectField({ label, children, error, reserveFeedback, ...props }) {
  const feedbackId = useId()
  return <label className={styles.field}>{label && <span>{label}</span>}
    <select {...props} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={error ? feedbackId : props['aria-describedby']}>{children}</select>
    {(reserveFeedback || error) && <FieldFeedback id={feedbackId} error={error} />}
  </label>
}

export function SemesterField({ all = false, ...props }) {
  return <SelectField label="Học kỳ" {...props} className={styles.semesterSelect}>
    <SemesterOptions all={all} />
  </SelectField>
}

export function SemesterOptions({ all = false }) {
  return <>
    {all && <option value="">Tất cả học kỳ</option>}
    {semesters.map(value => <option key={value} value={value}>Học kỳ {value === '1' ? 'I' : 'II'}</option>)}
  </>
}

export function NoResults({ children = 'Không có dữ liệu phù hợp' }) {
  return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={children} />
}

export function PrintButton({ children = 'In / Lưu PDF' }) {
  return <Button onClick={() => window.print()}>{children}</Button>
}

export function AcademicDocument({ title, meta, children }) {
  return <article className={styles.document} data-academic-document>
    <header>
      <img width="46" height="46" alt="" src={brandAsset(brand.emblem)} />
      <div><strong>{brand.schoolName.toLocaleUpperCase('vi')}</strong><p>{productName}</p></div>
    </header>
    <h2>{title}</h2><p>{meta}</p>{children}
  </article>
}
