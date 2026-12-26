// الشاشة الرئيسية: نقطة الوصول المركزية لوحدات النظام
// تُبنى من سجل الوحدات المركزي، فإضافة وحدة لا تتطلب إعادة بناء الشاشة
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Badge, Button, Dropdown, Tag } from 'antd'
import {
  ApartmentOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  BankOutlined,
  BarChartOutlined,
  CalculatorOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  InboxOutlined,
  SafetyOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  AppstoreOutlined,
  StarOutlined as StarCardIcon,
  StarFilled,
  StarOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import AppCard from '../../components/ui/AppCard'
import AppEmpty from '../../components/data-display/AppEmpty'
import { currentContext, modulePath, visibleModules } from '../modules'
import { favoritesStore } from '../favorites'
import './HomePage.css'

// أيقونة كل وحدة من مكتبة أيقونات Ant Design الحالية في المشروع
const moduleIcons: Record<string, ReactNode> = {
  accounting: <CalculatorOutlined />,
  sales: <ShoppingCartOutlined />,
  purchases: <ShoppingOutlined />,
  items: <AppstoreOutlined />,
  inventory: <InboxOutlined />,
  customers: <TeamOutlined />,
  reports: <BarChartOutlined />,
  suppliers: <UsergroupAddOutlined />,
  cashBanks: <BankOutlined />,
  usersPermissions: <SafetyOutlined />,
  companiesBranches: <ApartmentOutlined />,
  settings: <SettingOutlined />,
}

function HomePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const userId = currentContext.userId
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    favoritesStore.list(userId),
  )

  const mainModules = visibleModules('main')
  const moreModules = visibleModules('more')
  const favoriteModules = favoriteIds
    .map((id) => [...mainModules, ...moreModules].find((m) => m.id === id))
    .filter((m) => m !== undefined)

  const toggleFavorite = (id: string) =>
    setFavoriteIds(favoritesStore.toggle(userId, id))

  return (
    <div className="home">
      {/* المفضلة الخاصة بالمستخدم الحالي */}
      <AppCard
        id="home-favorites"
        title={t('home.favorites')}
        extra={
          <Dropdown
            trigger={['click']}
            menu={{
              items: moreModules.map((m) => ({
                key: m.id,
                icon: moduleIcons[m.id],
                label: t(`modules.${m.id}.title`),
              })),
              onClick: ({ key }) => navigate(modulePath(key)),
            }}
          >
            <Button icon={<EllipsisOutlined />}>{t('home.more')}</Button>
          </Dropdown>
        }
      >
        {favoriteModules.length === 0 ? (
          <AppEmpty description={t('home.favoritesEmpty')} />
        ) : (
          <ul className="home-favorites">
            {favoriteModules.map((m, index) => (
              <li key={m.id} className="home-favorite">
                <button
                  type="button"
                  className="home-favorite-open"
                  onClick={() => navigate(modulePath(m.id))}
                >
                  <span className="home-module-icon">{moduleIcons[m.id]}</span>
                  {t(`modules.${m.id}.title`)}
                </button>
                <span className="home-favorite-actions">
                  <Button
                    type="text"
                    aria-label={t('home.moveUp')}
                    disabled={index === 0}
                    icon={<ArrowUpOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.move(userId, m.id, -1))
                    }
                  />
                  <Button
                    type="text"
                    aria-label={t('home.moveDown')}
                    disabled={index === favoriteModules.length - 1}
                    icon={<ArrowDownOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.move(userId, m.id, 1))
                    }
                  />
                  <Button
                    type="text"
                    danger
                    aria-label={t('home.removeFavorite')}
                    icon={<DeleteOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.remove(userId, m.id))
                    }
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </AppCard>

      {/* الوحدات الرئيسية */}
      <section aria-label={t('home.modules')}>
        <h2 className="home-section-title">{t('home.modules')}</h2>
        <div className="home-modules">
          {mainModules.map((m) => {
            const isFavorite = favoriteIds.includes(m.id)
            return (
              <AppCard key={m.id} className="home-module" hoverable>
                <button
                  type="button"
                  className="home-module-open"
                  onClick={() => navigate(modulePath(m.id))}
                >
                  <span className="home-module-icon home-module-icon-lg">
                    {moduleIcons[m.id]}
                  </span>
                  <span className="home-module-title">
                    {t(`modules.${m.id}.title`)}
                  </span>
                  <span className="home-module-desc">
                    {t(`modules.${m.id}.description`)}
                  </span>
                  {/* حالة صادقة: الوحدة غير منفذة بعد */}
                  {!m.implemented && (
                    <Tag>
                      <Badge status="default" text={t('home.comingSoon')} />
                    </Tag>
                  )}
                </button>
                <Button
                  type="text"
                  className="home-module-star"
                  aria-label={
                    isFavorite
                      ? t('home.removeFavorite')
                      : t('home.addFavorite')
                  }
                  aria-pressed={isFavorite}
                  icon={isFavorite ? <StarFilled /> : <StarOutlined />}
                  onClick={() => toggleFavorite(m.id)}
                />
              </AppCard>
            )
          })}
          {/* بطاقة المفضلة ضمن بطاقات الوحدات: تفتح قسم المفضلة أعلاه */}
          <AppCard className="home-module" hoverable>
            <button
              type="button"
              className="home-module-open"
              onClick={() =>
                document
                  .getElementById('home-favorites')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              <span className="home-module-icon home-module-icon-lg">
                <StarCardIcon />
              </span>
              <span className="home-module-title">{t('home.favorites')}</span>
              <span className="home-module-desc">
                {t('home.favoritesCount', { count: favoriteModules.length })}
              </span>
            </button>
          </AppCard>
        </div>
      </section>
    </div>
  )
}

export default HomePage
