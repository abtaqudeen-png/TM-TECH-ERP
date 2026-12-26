// تشغيل React
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// إعدادات Ant Design الأساسية
import 'antd/dist/reset.css'

// تهيئة الترجمة بلغة المستخدم المحفوظة قبل أول عرض
import { initI18n } from './i18n'

// تنسيقات النظام وخطوطه
import './index.css'

// المكون الرئيسي
import App from './app/App'

// انتظار لغة المستخدم وترجمتها حتى لا تظهر مفاتيح أو لغة خاطئة لحظيًا
void initI18n().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
