// صفحة وحدة مؤقتة صادقة: الوحدة غير منفذة بعد
// ومن داخلها تُضاف الشاشة إلى المفضلة أو تُحذف منها بالنجمة
import { useState } from 'react'
import { Button, Tag } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'

import AppCard from '../../../components/ui/AppCard'
import AppEmpty from '../../../components/data-display/AppEmpty'
import { currentContext, findModule } from '../../modules'
import { favoritesStore } from '../../favorites'

function ModulePage({ moduleId: moduleIdProp }: { moduleId?: string } = {}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const params = useParams()
  const moduleId = moduleIdProp ?? params.moduleId
  const systemModule = findModule(moduleId)
  const userId = currentContext.userId
  const [isFavorite, setIsFavorite] = useState(
    () => systemModule !== undefined && favoritesStore.isFavorite(userId, systemModule.id),
  )

  if (!systemModule) {
    return (
      <AppCard>
        <AppEmpty description={t('notFound.description')} />
        <Button type="primary" onClick={() => navigate('/')}>
          {t('common.backHome')}
        </Button>
      </AppCard>
    )
  }

  return (
    <AppCard
      title={
        <span>
          {t(`modules.${systemModule.id}.title`)}{' '}
          {/* حالة صادقة: شاشة الوحدة غير منفذة بعد */}
          {!systemModule.implemented && <Tag>{t('home.comingSoon')}</Tag>}
        </span>
      }
      extra={
        <Button
          type="text"
          aria-label={
            isFavorite ? t('home.removeFavorite') : t('home.addFavorite')
          }
          aria-pressed={isFavorite}
          icon={isFavorite ? <StarFilled /> : <StarOutlined />}
          onClick={() => {
            favoritesStore.toggle(userId, systemModule.id)
            setIsFavorite(!isFavorite)
          }}
        />
      }
    >
      <AppEmpty description={t('home.moduleNotImplemented')} />
      <Button onClick={() => navigate('/')}>{t('common.backHome')}</Button>
    </AppCard>
  )
}

export default ModulePage
