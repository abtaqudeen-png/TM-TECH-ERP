// الهيكل العام للتطبيق: قائمة جانبية وشريط علوي ومنطقة محتوى
// جميع الشاشات المستقبلية تُعرض داخل منطقة المحتوى عبر Outlet
import { Suspense, lazy, useEffect, useState } from 'react'
import { Badge, Button, Dropdown, Layout, Menu } from 'antd'
import {
  BellOutlined,
  DashboardOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigate, useNavigation } from 'react-router'

import LanguageSwitcher from '../../components/i18n/LanguageSwitcher'
import ThemeModeToggle from '../../components/ui/ThemeModeToggle'
import KeyboardLayer from '../KeyboardLayer'
import PageTabs from './PageTabs'
import UserMenu from './UserMenu'
import { HOME_PATH, closeTab, isTabbablePath, loadTabs, openTab, saveTabs } from '../tabs'

// صفحات التبويبات تُبقى حية مخفية عند التنقل، فتحتفظ بحالتها كما تركها المستخدم
const HomePage = lazy(() => import('../pages/home/HomePage'))
const ModulePage = lazy(() => import('../pages/modules/ModulePage'))
const ShortcutPage = lazy(() => import('../pages/shortcuts/ShortcutPage'))
// شاشة القيود اليومية المنفذة تحل محل الصفحة المؤقتة في تبويبها
const JournalEntriesPage = lazy(
  () => import('../pages/journal-entries/JournalEntriesPage'),
)
// شاشتا الفواتير المنفذتان تحلان محل الصفحات المؤقتة في تبويباتهما
const SalesInvoicesPage = lazy(
  () => import('../pages/invoices/SalesInvoicesPage'),
)
const PurchaseInvoicesPage = lazy(
  () => import('../pages/invoices/PurchaseInvoicesPage'),
)
// شاشة العملاء والموردين المنفذة تحل محل الصفحة المؤقتة في تبويبها واختصاراتها
const CustomersSuppliersPage = lazy(
  () => import('../pages/customers-suppliers/CustomersSuppliersPage'),
)

function TabPage({ path }: { path: string }) {
  if (path === HOME_PATH) return <HomePage />
  if (path === '/modules/journalEntries') return <JournalEntriesPage />
  if (path === '/modules/sales' || path === '/shortcuts/salesInvoices')
    return <SalesInvoicesPage />
  if (
    path === '/modules/purchases' ||
    path === '/shortcuts/purchaseInvoices' ||
    path === '/shortcuts/purchaseInvoice'
  )
    return <PurchaseInvoicesPage />
  if (path === '/modules/customers') return <CustomersSuppliersPage />
  if (path === '/shortcuts/creditCustomers')
    return <CustomersSuppliersPage initialTab="customer" />
  if (path === '/shortcuts/suppliers')
    return <CustomersSuppliersPage initialTab="supplier" />
  if (path === '/shortcuts/addCustomer')
    return <CustomersSuppliersPage initialNew="customer" />
  if (path === '/shortcuts/addSupplier')
    return <CustomersSuppliersPage initialNew="supplier" />
  const moduleMatch = path.match(/^\/modules\/([^/]+)$/)
  if (moduleMatch) return <ModulePage moduleId={moduleMatch[1]} />
  const shortcutMatch = path.match(/^\/shortcuts\/([^/]+)$/)
  if (shortcutMatch) return <ShortcutPage shortcutId={shortcutMatch[1]} />
  return null
}
import { currentContext } from '../modules'

import logo from '../../assets/logo.svg'
import PageLoading from './PageLoading'
import './AppLayout.css'

const { Header, Sider, Content } = Layout


function AppLayout() {
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState(false)

  // عناصر التنقل الرئيسية بمفاتيح ترجمة لا نصوص ثابتة
  // عند إضافة شاشة جديدة: أضف عنصرًا هنا ومسارًا مقابلًا في routes.tsx
  const navItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: t('nav.home'),
    },
  ]
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigation()

  // حالة تحميل الصفحة التالية أثناء التنقل (Lazy Loading)
  const isLoadingPage = navigation.state === 'loading'

  // تبويبات الصفحات المفتوحة: تُستعاد محليًا، وكل صفحة معروفة تُفتح تبويبًا
  // دون تكرار، والرابط متزامن مع التبويب النشط دائمًا
  const [tabPaths, setTabPaths] = useState<string[]>(() => loadTabs())
  const activePath = location.pathname
  const isTabbable = isTabbablePath(activePath)

  // التبويب النشط يظهر دائمًا في الشريط ولو لم يُحفظ بعد
  const displayedTabs = isTabbable ? openTab(tabPaths, activePath) : tabPaths

  // كل صفحة تُفتح تُثبَّت في حالة التبويبات نفسها، لا تُعرض مشتقة من
  // المسار النشط فقط؛ وإلا اختفى تبويبها فور التبديل لصفحة أخرى
  const [syncedPath, setSyncedPath] = useState<string | null>(null)
  if (syncedPath !== activePath) {
    setSyncedPath(activePath)
    if (isTabbable) setTabPaths(openTab(tabPaths, activePath))
  }

  useEffect(() => {
    saveTabs(displayedTabs)
  }, [displayedTabs])

  const closePageTab = (path: string) => {
    const result = closeTab(displayedTabs, path, activePath)
    setTabPaths(result.paths)
    if (result.nextActive !== activePath) navigate(result.nextActive)
  }

  // Ctrl+W يغلق التبويب النشط؛ بعض المتصفحات تحجزه لإغلاق نافذتها
  // فلا يصلنا، ويعمل كاملًا في نسخة سطح المكتب
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'w') {
        if (activePath !== HOME_PATH && isTabbable) {
          event.preventDefault()
          closePageTab(activePath)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <Layout className="app-shell">
      {/* طبقة العمل بالكيبورد: اختصارات عامة وبحث ومساعدة */}
      <KeyboardLayer />
      <Sider
        className="app-sider"
        width={250}
        collapsedWidth={72}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        trigger={null}
      >
        <div className="app-brand">
          <img src={logo} alt={t('layout.logoAlt')} width={36} height={36} />
          {!collapsed && <span className="app-brand-name">{t('app.name')}</span>}
        </div>

        <Menu
          className="app-menu"
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={navItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>

      <Layout className="app-main">
        <Header className="app-header">
          <Button
            type="text"
            aria-label={collapsed ? t('layout.expandSidebar') : t('layout.collapseSidebar')}
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
          />
          <span className="app-header-title">{t('app.name')}</span>
          {/* المستخدم الحالي والشركة والفرع (بيانات تجريبية حتى ربط الخادم) */}
          <span className="app-header-context">
            {t(currentContext.userNameKey)} · {t(currentContext.companyNameKey)}
            {' · '}
            {t(currentContext.branchNameKey)}
          </span>
          <div className="app-header-language">
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  {
                    key: 'empty',
                    disabled: true,
                    label: t('layout.noNotifications'),
                  },
                ],
              }}
            >
              <Badge count={currentContext.notificationsCount} size="small">
                <Button
                  type="text"
                  aria-label={t('layout.notifications')}
                  icon={<BellOutlined />}
                />
              </Badge>
            </Dropdown>
            <UserMenu />
            <ThemeModeToggle />
            <LanguageSwitcher />
          </div>
        </Header>

        <Content className="app-content">
          <div className="app-content-inner">
            <PageTabs
              paths={displayedTabs}
              activePath={activePath}
              onSelect={(path) => navigate(path)}
              onClose={closePageTab}
            />
            {isTabbable ? (
              // الصفحات المفتوحة حية مخفية عدا النشطة، فلا تضيع حالتها
              displayedTabs.map((path) => (
                <div
                  key={path}
                  hidden={path !== activePath}
                  className={path === activePath ? 'app-page-enter' : undefined}
                >
                  <Suspense fallback={<PageLoading />}>
                    <TabPage path={path} />
                  </Suspense>
                </div>
              ))
            ) : (
              <div className="app-page-enter" key={location.pathname}>
                {isLoadingPage ? <PageLoading /> : <Outlet />}
              </div>
            )}
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
