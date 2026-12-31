import { useState } from 'react'
import { Alert, Button, Input } from 'antd'
import { AcademicLink, Heading, SelectField } from './academicUi.jsx'
import { averageFormula, classesOver, currentRules, displayScore, find, gradeLevels, newId, regulationErrors, saveClassDefinition, saveRegulations, semesters } from './academicData.js'
import { useSaving } from './useSaving.js'
import { useUnsavedChanges } from './useUnsavedChanges.js'
import styles from './SystemAdministration.module.css'
import shared from './Academics.module.css'

const labels = { minAge: 'Tuổi tối thiểu', maxAge: 'Tuổi tối đa', capacity: 'Sĩ số tối đa',
  minScore: 'Điểm tối thiểu', maxScore: 'Điểm tối đa', subjectPass: 'Điểm đạt môn', semesterPass: 'Điểm đạt học kỳ' }

function Section({ title, children }) {
  return <section className={styles.section}><h2>{title}</h2><div>{children}</div></section>
}

export function Regulations({ data, save }) {
  const policy = currentRules(data)
  const [draft, setDraft] = useState({})
  const [review, setReview] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [classDraft, setClassDraft] = useState(null)
  const [submit, saving] = useSaving(save)
  const names = { ...labels, ...Object.fromEntries(policy.scoreTypes.flatMap(({ code, name }) =>
    [['columns-' + code, name + ' · Số cột'], ['weight-' + code, name + ' · Hệ số']])) }
  const applied = { ...policy, ...Object.fromEntries(policy.scoreTypes.flatMap(({ code, columns, weight }) =>
    [['columns-' + code, columns], ['weight-' + code, weight]])) }
  const values = Object.fromEntries(Object.keys(names).map(key => [key, draft[key] === '' ? NaN : Number(draft[key] ?? applied[key])]))
  values.scoreTypes = policy.scoreTypes.map(row => ({ ...row, columns: values['columns-' + row.code], weight: values['weight-' + row.code] }))
  const changed = Object.keys(names).filter(key => values[key] !== applied[key])
  const moreColumns = policy.scoreTypes.some((row, index) => values.scoreTypes[index].columns > row.columns)
  const errors = regulationErrors(values)
  const classOriginal = find(data.classes, classDraft?.id)
  const classDirty = classDraft && (classDraft.name !== (classOriginal?.name ?? '') || classDraft.level !== (classOriginal?.level ?? gradeLevels[0]))
  const { confirmLeave } = useUnsavedChanges(Boolean(changed.length || classDirty), 'Có thay đổi chưa lưu. Rời trang?')
  const exceeding = classesOver(data, values.capacity || policy.capacity)
  const blocked = exceeding.length > 0 && values.capacity < policy.capacity

  function field(key) {
    const isScore = /Pass$|Score$|^weight-/.test(key)
    const isColumns = key.startsWith('columns-')
    return <label className={shared.field} key={key}>{names[key]}
      <Input type="number" min={isScore || isColumns ? 0 : 1} max={isScore || isColumns ? 10 : undefined} step={isScore ? 'any' : 1}
        value={draft[key] ?? applied[key]} status={errors[key] ? 'error' : undefined}
        aria-invalid={Boolean(errors[key])} aria-describedby={'rule-' + key}
        onChange={event => { setDraft({ ...draft, [key]: event.target.value }); setReview(false); setFeedback('') }} />
      <small id={'rule-' + key}>{errors[key] || 'Đang áp dụng: ' + applied[key]}</small>
    </label>
  }

  function beginClass(id) {
    const group = find(data.classes, id)
    const open = () => setClassDraft({ id, name: group?.name ?? '', level: group?.level ?? gradeLevels[0] })
    if (classDirty) confirmLeave(open)
    else open()
  }

  return <>
    <Heading title="Quy định" />
    <div className={styles.settings}>
      <Section title="Tiếp nhận học sinh">
        <p>Tuổi tiếp nhận tính theo năm hiện tại trừ năm sinh.</p>
        <div className={styles.fields}>{field('minAge')}{field('maxAge')}</div>
      </Section>
      <Section title="Tổ chức lớp học">
        <div className={styles.fields}>{field('capacity')}</div>
        {exceeding.length > 0 && <Alert type={blocked ? 'error' : 'warning'} title={'Vượt giới hạn: ' + exceeding.map(group => group.name).join(', ')}
          description={blocked ? 'Không lưu được. Chuyển bớt học sinh sang lớp khác hoặc nhập sĩ số lớn hơn.' : 'Danh sách học sinh hiện có được giữ lại.'} />}
        <div className={shared.actions + ' ' + styles.classActions}>
          <AcademicLink to="classes">Xem danh sách lớp</AcademicLink>
          <Button onClick={() => beginClass('')}>Thêm lớp</Button>
          <SelectField label="Chỉnh sửa lớp" value={classDraft?.id ?? ''} onChange={event => {
            if (event.target.value) beginClass(event.target.value)
          }}><option value="">Chọn lớp</option>{data.classes.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}</SelectField>
        </div>
        {classDraft && <form className={styles.classForm} onSubmit={async event => {
          event.preventDefault()
          const id = classDraft.id || newId('LOP')
          if (await submit(current => saveClassDefinition(current, { ...classDraft, id }))) {
            setClassDraft(null)
            setFeedback('Đã lưu thông tin lớp.')
          }
        }}>
          <label className={shared.field}>Tên lớp<Input value={classDraft.name} maxLength={30} required
            onChange={event => setClassDraft({ ...classDraft, name: event.target.value })} /></label>
          <SelectField label="Khối" value={classDraft.level} onChange={event => setClassDraft({ ...classDraft, level: event.target.value })}>
            {gradeLevels.map(level => <option key={level}>{level}</option>)}
          </SelectField>
          <div className={shared.actions + ' ' + styles.classFormActions}><Button type="primary" htmlType="submit" loading={saving} disabled={!classDirty}>Lưu thông tin lớp</Button>
            <Button onClick={() => setClassDraft(null)}>Hủy</Button></div>
        </form>}
      </Section>
      <Section title="Chương trình học">
        <p>{data.subjects.filter(subject => subject.active).length} môn đang áp dụng · {semesters.length} học kỳ</p>
        <p>{data.subjects.filter(subject => subject.active).map(subject => subject.name).join(', ') || 'Chưa có môn đang áp dụng.'}</p>
        <AcademicLink to="subjects">Quản lý danh mục môn học</AcademicLink>
      </Section>
      <Section title="Điểm số và hệ số">
        <div className={styles.accountFields}>{field('minScore')}{field('maxScore')}
          {policy.scoreTypes.map(({ code }) => ['columns-', 'weight-'].map(prefix => field(prefix + code)))}</div>
        <p>Số cột là số lần kiểm tra của mỗi môn trong một học kỳ. Nhập 0 nếu không dùng loại điểm đó. Cột đã có điểm thì không giảm được.</p>
      </Section>
      <Section title="Đánh giá kết quả học tập">
        <div className={styles.fields}>{field('subjectPass')}{field('semesterPass')}</div>
        {!Object.keys(errors).length && <p>{averageFormula(values.scoreTypes)}</p>}
        <p>Còn cột chưa có điểm thì môn đó chưa có điểm trung bình. Điểm 0 vẫn được tính.</p>
        <p>TB học kỳ là trung bình cộng TB môn của các môn áp dụng khi đã đủ điểm.</p>
        <p>TB được làm tròn 2 chữ số thập phân, xét đạt theo số đã làm tròn. Học kỳ đã chốt giữ số cột, hệ số và điểm đạt tại lúc chốt.</p>
      </Section>
      {review && <Section title="Xác nhận thay đổi">
        <ul>{changed.map(key => <li key={key}>{names[key]}: {displayScore(applied[key])} → {displayScore(values[key])}</li>)}</ul>
        <p>Quy định mới áp dụng cho tiếp nhận, xếp lớp và tính kết quả các học kỳ chưa chốt. Báo cáo đã lưu giữ số liệu tại thời điểm lập.</p>
        {moreColumns && <Alert type="warning" title="Thêm cột điểm thì học sinh ở học kỳ chưa chốt sẽ thành Chưa đủ điểm cho đến khi nhập đủ cột mới." />}
        <Button type="primary" loading={saving} onClick={async () => {
          if (await submit(current => saveRegulations(current, values))) { setDraft({}); setReview(false); setFeedback('Đã lưu quy định.') }
        }}>Xác nhận lưu</Button>
      </Section>}
      <div className={styles.footer}>
        <Button type="primary" disabled={!changed.length || Object.keys(errors).length > 0 || blocked || review}
          onClick={() => setReview(true)}>Xem thay đổi</Button>
        <Button disabled={!changed.length} onClick={() => { setDraft({}); setReview(false) }}>Hủy thay đổi</Button>
        {feedback && <span role="status">{feedback}</span>}
      </div>
    </div>
  </>
}
