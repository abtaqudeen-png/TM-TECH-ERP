// قائمة المستخدم في الشريط العلوي بجانب التنبيهات
// تبديل المستخدم وتسجيل الخروج واجهاتيًا فقط حتى ربط الخادم:
// الخروج يمسح حالة الجلسة الواجهاتية والتبويبات، ولا يمس اسم «تذكّرني»
import { useState } from 'react'
import { Button, Dropdown, Modal } from 'antd'
import { LogoutOutlined, SwapOutlined, UserOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { currentContext } from '../modules'
import { HOME_PATH, saveTabs } from '../tabs'

export const sessionUsernameKey = 'tm-tech-erp-session-username'
export const switchUsernameKey = 'tm-tech-erp-switch-username'

function readSessionUsername(): string {
  try {
    return window.sessionStorage.getItem(sessionUsernameKey) ?? ''
  } catch {
    return ''
  }
}

function UserMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const sessionUsername = readSessionUsername()
  const displayName = sessionUsername || t(currentContext.userNameKey)

  // تبديل المستخدم: عودة لشاشة الدخول واسم الحالي ظاهر فيها قابل للتغيير
  const switchUser = () => {
    try {
      if (sessionUsername) {
        window.sessionStorage.setItem(switchUsernameKey, sessionUsername)
      }
    } catch {
      // تعذر الحفظ لا يمنع الانتقال
    }
    navigate('/login')
  }

  // تسجيل الخروج: مسح جلسة الواجهة والتبويبات المفتوحة،
  // وإبقاء اسم المستخدم المحفوظ بـ«تذكّرني» كما هو
  const logout = () => {
    try {
      window.sessionStorage.removeItem(sessionUsernameKey)
      window.sessionStorage.removeItem(switchUsernameKey)
    } catch {
      // لا شيء يلزم المستخدم هنا
    }
    saveTabs([HOME_PATH])
    setConfirmOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <>
      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            {
              key: 'switchUser',
              icon: <SwapOutlined />,
              label: t('userMenu.switchUser'),
            },
            {
              key: 'logout',
              icon: <LogoutOutlined />,
              label: t('userMenu.logout'),
            },
          ],
          onClick: ({ key }) => {
            if (key === 'switchUser') switchUser()
            if (key === 'logout') setConfirmOpen(true)
          },
        }}
      >
        <Button
          type="text"
          aria-label={`${t('userMenu.title')}: ${displayName}`}
          icon={<UserOutlined />}
        >
          <span className="app-header-username">{displayName}</span>
        </Button>
      </Dropdown>
      <Modal
        open={confirmOpen}
        title={t('userMenu.logoutConfirmTitle')}
        okText={t('userMenu.logout')}
        cancelText={t('userMenu.cancel')}
        onOk={logout}
        onCancel={() => setConfirmOpen(false)}
      >
        {t('userMenu.logoutConfirm')}
      </Modal>
    </>
  )
}

export default UserMenu
