import { SelectField } from './academicUi.jsx'

// Chọn năm học đang xem. Chỉ hiện khi đã có từ hai năm học trở lên.
export function YearField({ remote }) {
  const { dto, setYear } = remote
  if (!(dto?.years?.length > 1)) return null
  return <SelectField label="Năm học" value={dto.year.id} onChange={event => setYear(Number(event.target.value))}>
    {dto.years.map(row => <option key={row.id} value={row.id}>{row.startYear}–{row.startYear + 1}</option>)}
  </SelectField>
}
