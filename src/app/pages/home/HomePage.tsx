// الشاشة الرئيسية: نقطة الوصول المركزية لوحدات النظام
// المبدأ: البساطة في الواجهة والعمق في الوظائف
// تُبنى من سجل الوحدات المركزي، فإضافة وحدة أو نقلها بين
// «الرئيسية» و«المزيد» أو إظهارها وإخفاؤها وترتيبها مستقبلًا
// يكون من السجل فقط، دون إعادة بناء الشاشة
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Dropdown, Tag } from 'antd'
import type { MenuProps } from 'antd'
import {
  AccountBookOutlined,
  ApartmentOutlined,
  AppstoreOutlined,
  AuditOutlined,
  BarcodeOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  BankOutlined,
  BarChartOutlined,
  BookOutlined,
  CalculatorOutlined,
  CreditCardOutlined,
  DatabaseOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  FallOutlined,
  FileSearchOutlined,
  FileTextOutlined,
  HistoryOutlined,
  InboxOutlined,
  LineChartOutlined,
  MoneyCollectOutlined,
  ReadOutlined,
  RollbackOutlined,
  SafetyOutlined,
  SettingOutlined,
  ShoppingCartOutlined,
  ShopOutlined,
  ShoppingOutlined,
  SolutionOutlined,
  StarFilled,
  StarOutlined,
  TeamOutlined,
  TransactionOutlined,
  UndoOutlined,
  UsergroupAddOutlined,
  WalletOutlined,
  ContainerOutlined,
  FileExcelOutlined,
  FormOutlined,
  FundOutlined,
  IdcardOutlined,
  PieChartOutlined,
  ProfileOutlined,
  ReconciliationOutlined,
  RiseOutlined,
  SnippetsOutlined,
  SwapOutlined,
  UserAddOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import AppCard from '../../../components/ui/AppCard'
import {
  currentContext,
  homeShortcuts,
  modulePath,
  moreModuleSections,
  shortcutFavoriteId,
  shortcutGroups,
  shortcutPath,
  visibleModules,
} from '../../modules'
import type { SystemModule } from '../../modules'
import { favoritesStore } from '../../favorites'
import { functionKeyForShortcut } from '../../keyboard-shortcuts'
import './HomePage.css'

// أيقونة كل وحدة من مكتبة أيقونات Ant Design الحالية في المشروع
const moduleIcons: Record<string, ReactNode> = {
  accounting: <CalculatorOutlined />,
  sales: <ShoppingCartOutlined />,
  purchases: <ShoppingOutlined />,
  inventory: <InboxOutlined />,
  customers: <TeamOutlined />,
  reports: <BarChartOutlined />,
  cashBanks: <BankOutlined />,
  expensesIncome: <TransactionOutlined />,
  usersPermissions: <SafetyOutlined />,
  companiesBranches: <ApartmentOutlined />,
  auditLog: <HistoryOutlined />,
  settings: <SettingOutlined />,
}

// أيقونة كل اختصار سريع من مكتبة الأيقونات الحالية نفسها
const shortcutIcons: Record<string, ReactNode> = {
  products: <AppstoreOutlined />,
  creditCustomers: <CreditCardOutlined />,
  suppliers: <UsergroupAddOutlined />,
  salaries: <WalletOutlined />,
  representative: <SolutionOutlined />,
  expenses: <FallOutlined />,
  pointOfSale: <ShopOutlined />,
  purchaseReport: <FileSearchOutlined />,
  purchaseInvoice: <FileTextOutlined />,
  purchaseReturn: <RollbackOutlined />,
  salesReturn: <UndoOutlined />,
  stocktaking: <AuditOutlined />,
  stockBalance: <DatabaseOutlined />,
  representativeLedger: <BookOutlined />,
  receiptVoucher: <MoneyCollectOutlined />,
  barcodePrinting: <BarcodeOutlined />,
  profitLoss: <LineChartOutlined />,
  customerBalances: <AccountBookOutlined />,
  salesReport: <BarChartOutlined />,
  generalLedger: <ReadOutlined />,
  paymentVoucher: <FormOutlined />,
  salesInvoices: <SnippetsOutlined />,
  purchaseInvoices: <ContainerOutlined />,
  addCustomer: <UserAddOutlined />,
  addSupplier: <ProfileOutlined />,
  addRepresentative: <IdcardOutlined />,
  itemMovementStatement: <SwapOutlined />,
  itemSales: <RiseOutlined />,
  expensesReport: <PieChartOutlined />,
  customerStatement: <ReconciliationOutlined />,
  supplierStatement: <FundOutlined />,
  representativeStatement: <BookOutlined />,
  itemProfits: <LineChartOutlined />,
  itemsExcelTransfer: <FileExcelOutlined />,
  customersExcelTransfer: <FileExcelOutlined />,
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
  // شريط المفضلة موحد: وحدة بمعرفها، أو اختصار بمعرف مسبوق بعلامته،
  // وكل عنصر بعنوانه وأيقونته ومسار صفحته
  const favoriteItems = favoriteIds
    .map((favoriteId) => {
      if (favoriteId.startsWith('shortcut:')) {
        const shortcut = homeShortcuts.find(
          (item) => shortcutFavoriteId(item.id) === favoriteId,
        )
        return shortcut
          ? {
              favoriteId,
              title: t(`home.shortcuts.${shortcut.id}`),
              icon: shortcutIcons[shortcut.id],
              path: shortcutPath(shortcut.id),
            }
          : undefined
      }
      const systemModule = [...mainModules, ...moreModules].find(
        (m) => m.id === favoriteId,
      )
      return systemModule
        ? {
            favoriteId,
            title: t(`modules.${systemModule.id}.title`),
            icon: moduleIcons[systemModule.id],
            path: modulePath(systemModule.id),
          }
        : undefined
    })
    .filter((item) => item !== undefined)

  const toggleFavorite = (id: string) =>
    setFavoriteIds(favoritesStore.toggle(userId, id))

  // قائمة «المزيد» مجمعة بعناوين صغيرة من سجل الوحدات،
  // ثم مجموعات الاختصارات الخمسة والثلاثين من سجلها المركزي،
  // بمجموعات Ant Design نفسها دون تغيير شكل الزر أو الشريط
  const moreModuleMenuItems: MenuProps['items'] = moreModuleSections
    .map((section) => ({
      type: 'group' as const,
      key: section,
      label: t(`home.moreGroups.${section}`),
      children: moreModules
        .filter((m) => m.moreSection === section)
        .map((m) => ({
          key: m.id,
          icon: moduleIcons[m.id],
          label: t(`modules.${m.id}.title`),
        })),
    }))
    .filter((group) => group.children.length > 0)

  const shortcutMenuItems: MenuProps['items'] = shortcutGroups
    .map((group) => ({
      type: 'group' as const,
      key: `shortcuts-${group}`,
      label: t(`home.shortcutGroups.${group}`),
      children: homeShortcuts
        .filter((shortcut) => shortcut.group === group)
        .sort((a, b) => a.order - b.order)
        .map((shortcut) => {
          const favoriteId = shortcutFavoriteId(shortcut.id)
          const isFavorite = favoriteIds.includes(favoriteId)
          const title = t(`home.shortcuts.${shortcut.id}`)
          // تلميح زر الوظيفة إن كان للاختصار واحد، ليتعلمه المستخدم من القائمة
          const functionKey = functionKeyForShortcut(shortcut.id)
          return {
            key: favoriteId,
            icon: shortcutIcons[shortcut.id],
            label: (
              <span className="home-shortcut-menu-label">
                <span>{title}</span>
                {functionKey && (
                  <kbd className="keyboard-key">{functionKey}</kbd>
                )}
                {/* نجمة المفضلة: تضيف أو تزيل دون فتح صفحة الاختصار */}
                <Button
                  type="text"
                  size="small"
                  className="home-module-star"
                  aria-label={`${
                    isFavorite
                      ? t('home.removeFavorite')
                      : t('home.addFavorite')
                  }: ${title}`}
                  aria-pressed={isFavorite}
                  icon={isFavorite ? <StarFilled /> : <StarOutlined />}
                  onClick={(event) => {
                    event.stopPropagation()
                    event.preventDefault()
                    toggleFavorite(favoriteId)
                  }}
                />
              </span>
            ),
          }
        }),
    }))
    .filter((group) => group.children.length > 0)

  const moreMenuItems: MenuProps['items'] = [
    ...(moreModuleMenuItems ?? []),
    ...(shortcutMenuItems ?? []),
  ]

  // عنصر المزيد إما وحدة بمفتاحها، أو اختصار بمفتاح مسبوق بعلامته
  const openMoreItem = (key: string) => {
    if (key.startsWith('shortcut:')) {
      const shortcut = homeShortcuts.find(
        (item) => item.id === key.slice('shortcut:'.length),
      )
      if (shortcut) navigate(shortcutPath(shortcut.id))
      return
    }
    navigate(modulePath(key))
  }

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
        {favoriteItems.length === 0 ? (
          <p className="home-favorites-empty">
            <StarOutlined aria-hidden />
            {t('home.favoritesEmpty')}
          </p>
        ) : (
          <ul className="home-favorites">
            {favoriteItems.map((item, index) => (
              <li key={item.favoriteId} className="home-favorite">
                <button
                  type="button"
                  className="home-favorite-open"
                  onClick={() => navigate(item.path)}
                >
                  <span className="home-module-icon">{item.icon}</span>
                  {item.title}
                </button>
                <span className="home-favorite-actions">
                  <Button
                    type="text"
                    size="small"
                    aria-label={t('home.moveUp')}
                    disabled={index === 0}
                    icon={<ArrowUpOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.move(userId, item.favoriteId, -1))
                    }
                  />
                  <Button
                    type="text"
                    size="small"
                    aria-label={t('home.moveDown')}
                    disabled={index === favoriteItems.length - 1}
                    icon={<ArrowDownOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.move(userId, item.favoriteId, 1))
                    }
                  />
                  <Button
                    type="text"
                    size="small"
                    danger
                    aria-label={t('home.removeFavorite')}
                    icon={<DeleteOutlined />}
                    onClick={() =>
                      setFavoriteIds(favoritesStore.remove(userId, item.favoriteId))
                    }
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
        {/* المزيد: قائمة منسدلة كما كانت، مجمعة بمجموعاتها الثلاث */}
        <Dropdown
          trigger={['click']}
          menu={{
            items: moreMenuItems,
            style: { maxHeight: '70vh', overflowY: 'auto' },
            onClick: ({ key }) => openMoreItem(key),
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
