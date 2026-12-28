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
import LanguageSwitcher from '../../../components/i18n/LanguageSwitcher'
import AppButton from '../../../components/ui/AppButton'
import { appVersion } from '../../auth'
import './LoginPage.css'

interface LoginFormValues {
  username: string
  password: string
  remember?: boolean
}

function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [forgotShown, setForgotShown] = useState(false)

  // مرحلة إنشاء الشاشات فقط: لا قيود دخول حاليًا،
  // والضغط على الزر ينتقل مباشرة إلى الرئيسية مهما كانت الحقول
  const onFinish = () => {
    navigate('/', { replace: true })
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
        >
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
              <AppCheckbox>{t('login.remember')}</AppCheckbox>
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
