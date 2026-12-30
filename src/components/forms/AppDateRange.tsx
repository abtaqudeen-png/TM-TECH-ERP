// مكون مشترك لفلتر التاريخ بصيغة «من – إلى»
// يُستخدم في قوائم النظام كلها حتى تظهر فلاتر التاريخ بصيغة واحدة،
// والعمل فيه بالكيبورد: Tab ينتقل من «من» إلى «إلى» طبيعيًا.
import AppInput from './AppInput'
import './AppDateRange.css'

interface Props {
  from: string
  to: string
  fromLabel: string
  toLabel: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
}

function AppDateRange({
  from,
  to,
  fromLabel,
  toLabel,
  onFromChange,
  onToChange,
}: Props) {
  return (
    <div className="app-date-range" role="group" aria-label={`${fromLabel} – ${toLabel}`}>
      <AppInput
        type="date"
        aria-label={fromLabel}
        value={from}
        max={to || undefined}
        onChange={(e) => onFromChange(e.target.value)}
      />
      <span className="app-date-range-separator" aria-hidden="true">
        –
      </span>
      <AppInput
        type="date"
        aria-label={toLabel}
        value={to}
        min={from || undefined}
        onChange={(e) => onToChange(e.target.value)}
      />
    </div>
  )
}

export default AppDateRange
