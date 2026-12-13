import { useId } from 'react'
import styles from './common.module.css'

export function FormSection({ title, description, children }) {
  const descriptionId = useId()

  return (
    <fieldset className={styles.formSection} aria-describedby={description ? descriptionId : undefined}>
      <legend className={styles.sectionTitle}>{title}</legend>
      {description && <p id={descriptionId} className={styles.description}>{description}</p>}
      {children}
    </fieldset>
  )
}
