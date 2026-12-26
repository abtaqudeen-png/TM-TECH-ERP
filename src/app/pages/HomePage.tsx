// صفحة البداية المؤقتة: الأساس جاهز، والشاشات تُبنى هنا تباعًا
import { useTranslation } from 'react-i18next'

import AppCard from '../../components/ui/AppCard'
import AppEmpty from '../../components/data-display/AppEmpty'

function HomePage() {
  const { t } = useTranslation()

  return (
    <AppCard title={t('app.name')}>
      <AppEmpty description={t('home.ready')} />
    </AppCard>
  )
}

export default HomePage
