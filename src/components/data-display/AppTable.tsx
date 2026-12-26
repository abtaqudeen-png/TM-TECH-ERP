// استيراد الجدول من Ant Design
import { Table } from 'antd'
import type { TableColumnsType, TableProps } from 'antd'
import { useTranslation } from 'react-i18next'

import { formatNumber } from '../../i18n/format'

// خصائص الجدول الأصلية مع نوع بيانات الصفوف
type AppTableProps<RecordType extends object> = TableProps<RecordType>

// نوع أعمدة الجدول، يُصدَّر لتسهيل تعريف الأعمدة في الشاشات
export type AppTableColumns<RecordType extends object> =
  TableColumnsType<RecordType>

// جدول موحد لعرض البيانات، مثل قوائم السجلات
// يدعم الترقيم والفرز والفلاتر بخصائص Ant Design الأصلية
// عند الحاجة إلى جداول ضخمة جدًا يمكن استبدال التنفيذ الداخلي بـ AG Grid
// دون تغيير واجهة الاستخدام في الشاشات
function AppTable<RecordType extends object>({
  size = 'middle',
  rowKey = 'id',
  pagination,
  locale,
  scroll = { x: 'max-content' },
  ...props
}: AppTableProps<RecordType>) {
  const { t } = useTranslation()

  return (
    <Table<RecordType>
      size={size}
      rowKey={rowKey}
      pagination={
        pagination ?? {
          pageSize: 10,
          showSizeChanger: true,
          // الإجمالي برقم منسق محليًا داخل نص مترجم
          showTotal: (total) =>
            t('table.total', { total: formatNumber(total) }),
        }
      }
      locale={locale ?? { emptyText: t('common.noData') }}
      scroll={scroll}
      {...props}
    />
  )
}

export default AppTable
