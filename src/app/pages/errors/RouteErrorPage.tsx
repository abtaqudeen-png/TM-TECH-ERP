// صفحة خطأ المسارات: تظهر عند فشل تحميل صفحة أو حدوث خطأ أثناء عرضها
import { useTranslation } from 'react-i18next'
import { useNavigate, useRouteError } from 'react-router'

import AppAlert from '../../../components/feedback/AppAlert'
import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'

function RouteErrorPage() {
  const { t } = useTranslation()
  const error = useRouteError()
  const navigate = useNavigate()

  // تسجيل تفاصيل الخطأ للمطور دون عرضها على المستخدم
  console.error('Route error:', error)

  return (
    <AppCard title={t('error.title')}>
      <AppAlert
        type="error"
        message={t('error.loadFailed')}
        description={t('error.description')}
      />
      <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
        <AppButton type="primary" onClick={() => window.location.reload()}>
          {t('common.retry')}
        </AppButton>
        <AppButton onClick={() => navigate('/')}>{t('common.backHome')}</AppButton>
      </div>
    </AppCard>
  )
}

export default RouteErrorPage
