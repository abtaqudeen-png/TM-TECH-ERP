// استيراد النافذة المنبثقة من Ant Design
import { Modal } from 'antd'
import type { ModalProps } from 'antd'
import { useTranslation } from 'react-i18next'

// اعتماد خصائص Ant Design الأصلية لتسهيل التوسع مستقبلًا
type AppModalProps = ModalProps

// نافذة منبثقة موحدة، مثل تأكيد الحذف أو نموذج إضافة سريع
// أزرارها بلغة الواجهة الحالية افتراضيًا وتُدمَّر محتوياتها عند الإخفاء حتى لا تبقى حالة قديمة
function AppModal({
  centered = true,
  destroyOnHidden = true,
  okText,
  cancelText,
  children,
  ...props
}: AppModalProps) {
  const { t } = useTranslation()

  return (
    <Modal
      centered={centered}
      destroyOnHidden={destroyOnHidden}
      okText={okText ?? t('common.confirm')}
      cancelText={cancelText ?? t('common.cancel')}
      {...props}
    >
      {children}
    </Modal>
  )
}

export default AppModal
