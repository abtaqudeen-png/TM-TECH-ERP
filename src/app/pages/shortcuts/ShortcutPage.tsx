// صفحة اختصار مؤقتة صادقة: الشاشة غير منفذة بعد
// تحمل عنوان الاختصار نفسه ووسم «قريبًا»، ومن داخلها تُضاف
// إلى المفضلة أو تُحذف منها بالنجمة كصفحات الوحدات
import { useState } from 'react'
import { Button, Tag } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'

import AppCard from '../../../components/ui/AppCard'
import AppEmpty from '../../../components/data-display/AppEmpty'
import { currentContext, findShortcut, shortcutFavoriteId } from '../../modules'
import { favoritesStore } from '../../favorites'

function ShortcutPage({ shortcutId: shortcutIdProp }: { shortcutId?: string } = {}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const params = useParams()
  const shortcutId = shortcutIdProp ?? params.shortcutId
  const shortcut = findShortcut(shortcutId)
  const userId = currentContext.userId
  const [isFavorite, setIsFavorite] = useState(
    () =>
      shortcut !== undefined &&
      favoritesStore.isFavorite(userId, shortcutFavoriteId(shortcut.id)),
  )

  if (!shortcut) {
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
          {t(`home.shortcuts.${shortcut.id}`)}{' '}
          {/* حالة صادقة: شاشة الاختصار غير منفذة بعد */}
          <Tag>{t('home.comingSoon')}</Tag>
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
            favoritesStore.toggle(userId, shortcutFavoriteId(shortcut.id))
            setIsFavorite(!isFavorite)
          }}
        />
      }
    >
      <AppEmpty description={t('home.shortcutNotImplemented')} />
      <Button onClick={() => navigate('/')}>{t('common.backHome')}</Button>
    </AppCard>
  )
}

export default ShortcutPage
