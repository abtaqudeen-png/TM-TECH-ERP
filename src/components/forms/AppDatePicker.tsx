// استيراد منتقي التاريخ من Ant Design
import { DatePicker } from 'antd'
import type { DatePickerProps } from 'antd'
import { useTranslation } from 'react-i18next'

// اعتماد خصائص Ant Design الأصلية لتسهيل التوسع مستقبلًا
type AppDatePickerProps = DatePickerProps

// منتقي تاريخ موحد لجميع نماذج النظام، مثل تاريخ إصدار السجل واستحقاقها
function AppDatePicker({
  size = 'middle',
  allowClear = true,
  format = 'YYYY-MM-DD',
  placeholder,
  ...props
}: AppDatePickerProps) {
  const { t } = useTranslation()

  return (
    <DatePicker
      size={size}
      allowClear={allowClear}
      format={format}
      placeholder={placeholder ?? t('datePicker.placeholder')}
      {...props}
    />
  )
}

export default AppDatePicker
