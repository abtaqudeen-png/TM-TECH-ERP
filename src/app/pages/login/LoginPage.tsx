// شاشة تسجيل الدخول LOGIN-001
// تصميم مؤسسي مميز: لوحة هوية داكنة بنمط دفتر أستاذ محاسبي
// (خطوط أعمدة دفترية) بجانب نموذج هادئ، دون قالب مواقع تقليدي
import { useState } from 'react'
import { Form, Input } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import logo from '../../../assets/logo.svg'
import AppAlert from '../../../components/feedback/AppAlert'
import AppCheckbox from '../../../components/forms/AppCheckbox'
import AppSelect from '../../../components/forms/AppSelect'
import LanguageSwitcher from '../../../components/i18n/LanguageSwitcher'
import AppButton from '../../../components/ui/AppButton'
import { appVersion } from '../../auth'
import { latestFiscalYear, mockFiscalYears } from './fiscal-years.mock'
import { sessionUsernameKey, switchUsernameKey } from '../../layout/UserMenu'
import './LoginPage.css'

interface LoginFormValues {
  fiscalYear: number
  username: string
  password: string
  remember?: boolean
}

// مفتاح حفظ اسم المستخدم وحده عند تفعيل «تذكّرني»؛ كلمة المرور لا تُحفظ مطلقًا
const rememberedUsernameKey = 'tm-tech-erp-remembered-username'

function readRememberedUsername(): string {
  try {
    return window.localStorage.getItem(rememberedUsernameKey) ?? ''
  } catch {
    return ''
  }
}

// تبديل المستخدم: الاسم الحالي يظهر في شاشة الدخول قابلًا للتغيير
function readSwitchUsername(): string {
  try {
    const value = window.sessionStorage.getItem(switchUsernameKey) ?? ''
    window.sessionStorage.removeItem(switchUsernameKey)
    return value
  } catch {
    return ''
  }
}

function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [forgotShown, setForgotShown] = useState(false)
  const [rememberedUsername] = useState(readRememberedUsername)
  const [switchUsername] = useState(readSwitchUsername)

  // مرحلة إنشاء الشاشات فقط: لا قيود دخول حاليًا،
  // والضغط على الزر ينتقل مباشرة إلى الرئيسية مهما كانت الحقول
  const onFinish = (values: LoginFormValues) => {
    try {
      if (values.remember && values.username?.trim()) {
        window.localStorage.setItem(rememberedUsernameKey, values.username.trim())
      } else {
        window.localStorage.removeItem(rememberedUsernameKey)
      }
      // اسم جلسة الواجهة الحالي لعرضه في الشريط العلوي وتبديل المستخدم
      if (values.username?.trim()) {
        window.sessionStorage.setItem(sessionUsernameKey, values.username.trim())
      }
    } catch {
      // تعذر الحفظ المحلي لا يمنع الدخول في مرحلة الواجهات
    }
    navigate('/', { replace: true })
  }

  // إلغاء تفعيل «تذكّرني» يحذف اسم المستخدم المحفوظ فورًا
  const onRememberChange = (checked: boolean) => {
    if (!checked) {
      try {
        window.localStorage.removeItem(rememberedUsernameKey)
      } catch {
        // لا شيء يلزم المستخدم هنا
      }
    }
  }

  return (
    <main className="login-shell">
      {/* لوحة الهوية: شعار واسم وترحيب وإصدار هادئ */}
      <section className="login-brand" aria-label={t('app.name')}>
        <div className="login-brand-top">
          <img src={logo} alt={t('layout.logoAlt')} width={56} height={56} />
          <span className="login-brand-name" dir="ltr">
            {t('app.name')}
          </span>
        </div>
        <div className="login-brand-copy">
          <h1>{t('login.welcome')}</h1>
          <p>{t('login.subtitle')}</p>
          {/* موضع مستقبلي هادئ لاختيار الشركة والفرع بعد الدخول */}
          <div className="login-ledger" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </div>
        </div>
        <p className="login-version" dir="ltr">
          {t('login.version', { version: appVersion })}
        </p>
      </section>

      {/* نموذج الدخول */}
      <section className="login-panel">
        <div className="login-panel-head">
          <h2>{t('login.title')}</h2>
          <LanguageSwitcher />
        </div>

        {forgotShown && (
          <AppAlert
            className="login-alert"
            type="info"
            title={t('login.forgotInfo')}
          />
        )}

        <Form<LoginFormValues>
          layout="vertical"
          requiredMark={false}
          onFinish={onFinish}
          autoComplete="on"
          initialValues={{
            fiscalYear: latestFiscalYear,
            username: switchUsername || rememberedUsername,
            remember: rememberedUsername !== '',
          }}
        >
          <Form.Item
            name="fiscalYear"
            label={t('login.fiscalYear')}
          >
            <AppSelect
              size="large"
              allowClear={false}
              options={mockFiscalYears}
              aria-label={t('login.fiscalYear')}
            />
          </Form.Item>

          <Form.Item
            name="username"
            label={t('login.username')}
          >
            <Input
              size="large"
              prefix={<UserOutlined aria-hidden />}
              autoComplete="username"
              placeholder={t('login.usernamePlaceholder')}
              aria-label={t('login.username')}
            />
          </Form.Item>

          <Form.Item
            name="password"
            label={t('login.password')}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined aria-hidden />}
              autoComplete="current-password"
              placeholder={t('login.passwordPlaceholder')}
              aria-label={t('login.password')}
              iconRender={(visible) => (
                <span
                  role="img"
                  aria-label={visible ? t('login.hidePassword') : t('login.showPassword')}
                >
                  {visible ? '◉' : '◎'}
                </span>
              )}
            />
          </Form.Item>

          <div className="login-row">
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <AppCheckbox onChange={(event) => onRememberChange(event.target.checked)}>
                {t('login.remember')}
              </AppCheckbox>
            </Form.Item>
            <AppButton
              type="link"
              className="login-forgot"
              onClick={() => setForgotShown(true)}
            >
              {t('login.forgot')}
            </AppButton>
          </div>

          <AppButton
            type="primary"
            htmlType="submit"
            block
            size="large"
            className="login-submit"
            icon={<LockOutlined aria-hidden />}
          >
            {t('login.submit')}
          </AppButton>
        </Form>
      </section>
    </main>
  )
}

export default LoginPage
