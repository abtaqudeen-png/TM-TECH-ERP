// الشاشة الرئيسية: نقطة الوصول المركزية لوحدات النظام
// المبدأ: البساطة في الواجهة والعمق في الوظائف
// تُبنى من سجل الوحدات المركزي، فإضافة وحدة أو نقلها بين
// «الرئيسية» و«المزيد» أو إظهارها وإخفاؤها وترتيبها مستقبلًا
// يكون من السجل فقط، دون إعادة بناء الشاشة
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Dropdown, Tag } from 'antd'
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
  StarFilled,
  StarOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import AppCard from '../../components/ui/AppCard'
import { currentContext, modulePath, visibleModules } from '../modules'
import type { SystemModule } from '../modules'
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

  // نجمة المفضلة موحدة في البطاقات وقائمة «المزيد»
  const favoriteStar = (m: SystemModule) => {
    const isFavorite = favoriteIds.includes(m.id)
    return (
      <Button
        type="text"
        size="small"
        className="home-module-star"
        aria-label={isFavorite ? t('home.removeFavorite') : t('home.addFavorite')}
        aria-pressed={isFavorite}
        icon={isFavorite ? <StarFilled /> : <StarOutlined />}
        onClick={() => toggleFavorite(m.id)}
      />
    )
  }

  return (
    <div className="home">
      {/* المفضلة الخاصة بالمستخدم الحالي: شريط مدمج لا يستهلك مساحة */}
      <section className="home-favorites-box" aria-label={t('home.favorites')}>
        <h2 className="home-section-title">{t('home.favorites')}</h2>
        {favoriteModules.length === 0 ? (
          <p className="home-favorites-empty">
            <StarOutlined aria-hidden />
            {t('home.favoritesEmpty')}
          </p>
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
                    size="small"
                    aria-label={t('home.moveUp')}
                    disabled={index === 0}
                    icon={<ArrowUpOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.move(userId, m.id, -1))
                    }
                  />
                  <Button
                    type="text"
                    size="small"
                    aria-label={t('home.moveDown')}
                    disabled={index === favoriteModules.length - 1}
                    icon={<ArrowDownOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.move(userId, m.id, 1))
                    }
                  />
                  <Button
                    type="text"
                    size="small"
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
        {/* المزيد: قائمة منسدلة كما كانت، للوحدات الأقل استخدامًا */}
        
        {/* المزيد: قائمة منسدلة للوحدات الأقل استخدامًا */}
        <Dropdown
          trigger={['click']}
          menu={{
            items: moreModules.map((m) => ({
              key: m.id,
              icon: moduleIcons[m.id],
              label: (
                <span className="home-more-menu-item">
                  <span>{t(`modules.${m.id}.title`)}</span>
                  {!m.implemented && (
                    <Tag>{t('home.comingSoon')}</Tag>
                  )}
                  <span
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    {favoriteStar(m)}
                  </span>
                </span>
              ),
            })),
            onClick: ({ key }) => navigate(modulePath(key)),
          }}
        >
          <Button className="home-more-button" icon={<EllipsisOutlined />}>
            {t('home.more')}
          </Button>
        </Dropdown>

      </section>

      {/* الوحدات الرئيسية الست */}
      <section aria-label={t('home.modules')}>
        <h2 className="home-section-title">{t('home.modules')}</h2>
        <div className="home-modules">
          {mainModules.map((m) => (
            <AppCard key={m.id} className="home-module" hoverable>
              <button
                type="button"
                className="home-module-open"
                onClick={() => navigate(modulePath(m.id))}
              >
                <span className="home-module-icon home-module-icon-lg">
                  {moduleIcons[m.id]}
                </span>
                <span className="home-module-texts">
                  <span className="home-module-title-row">
                    <span className="home-module-title">
                      {t(`modules.${m.id}.title`)}
                    </span>
                    {/* حالة صادقة: الوحدة غير منفذة بعد */}
                    {!m.implemented && <Tag>{t('home.comingSoon')}</Tag>}
                  </span>
                </span>
              </button>
              {favoriteStar(m)}
            </AppCard>
          ))}
        </div>
      </section>

    </div>
  )
}

export default HomePage
