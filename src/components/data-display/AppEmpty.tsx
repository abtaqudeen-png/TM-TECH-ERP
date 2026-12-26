// استيراد حالة الفراغ من Ant Design
import { Empty } from 'antd'
import type { EmptyProps } from 'antd'
import { useTranslation } from 'react-i18next'

// اعتماد خصائص Ant Design الأصلية لتسهيل التوسع مستقبلًا
type AppEmptyProps = EmptyProps

// حالة فراغ موحدة تظهر عند عدم وجود بيانات، ويمكن تمرير زر إجراء بداخلها
function AppEmpty({
  description,
  image = Empty.PRESENTED_IMAGE_SIMPLE,
  children,
  ...props
}: AppEmptyProps) {
  const { t } = useTranslation()

  return (
    <Empty
      description={description ?? t('common.noData')}
      image={image}
      {...props}
    >
      {children}
    </Empty>
  )
}

export default AppEmpty
