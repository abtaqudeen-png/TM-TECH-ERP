// صفحة المسار غير الموجود
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'
import AppEmpty from '../../../components/data-display/AppEmpty'

function NotFoundPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <AppCard>
      <AppEmpty description={t('notFound.description')} />
      <div style={{ marginTop: 16, textAlign: 'center' }}>
        <AppButton type="primary" onClick={() => navigate('/')}>
          {t('common.backHome')}
        </AppButton>
      </div>
    </AppCard>
  )
}

export default NotFoundPage
