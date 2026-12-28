// الهيكل العام للتطبيق: قائمة جانبية وشريط علوي ومنطقة محتوى
// جميع الشاشات المستقبلية تُعرض داخل منطقة المحتوى عبر Outlet
import { useState } from 'react'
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
            <ThemeModeToggle />
            <LanguageSwitcher />
          </div>
        </Header>

        <Content className="app-content">
          <div className="app-content-inner app-page-enter" key={location.pathname}>
            {isLoadingPage ? <PageLoading /> : <Outlet />}
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
