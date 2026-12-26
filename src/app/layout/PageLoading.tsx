// مؤشر تحميل موحد يظهر أثناء تحميل صفحة (Lazy Loading)
import { useTranslation } from 'react-i18next'

import AppSpin from '../../components/feedback/AppSpin'
import './PageLoading.css'

function PageLoading() {
  const { t } = useTranslation()

  return (
    <div className="page-loading" role="status" aria-live="polite">
      <AppSpin size="large" />
      <p>{t('loading.page')}</p>
    </div>
  )
}

export default PageLoading
