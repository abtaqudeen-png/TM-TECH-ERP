// المكون الرئيسي: يربط المسارات بإعدادات Ant Design للغة الحالية واتجاهها
// عند تبديل اللغة تُحدَّث لغة Ant Design والاتجاه دون إعادة بناء الشاشات
import { useEffect, useState } from 'react'
import { ConfigProvider } from 'antd'
import type { Locale } from 'antd/es/locale'
import { useTranslation } from 'react-i18next'
import { RouterProvider } from 'react-router'

import { getCurrentLanguage } from '../i18n'
import { languageMeta } from '../i18n/languages'
import { loadAntdLocale } from './locale'
import { router } from './routes'
import { themeForMode } from './theme'
import ThemeModeProvider from './ThemeModeProvider'
import { useThemeMode } from './theme-mode'

function App() {
  return (
    <ThemeModeProvider>
      <AppShell />
    </ThemeModeProvider>
  )
}

function AppShell() {
  const { i18n } = useTranslation()
  const { mode } = useThemeMode()
  const language = getCurrentLanguage()
  const [antdLocale, setAntdLocale] = useState<Locale | undefined>(undefined)

  // تحميل لغة Ant Design المقابلة عند بدء التشغيل وكل تبديل لغة
  useEffect(() => {
    let cancelled = false
    void loadAntdLocale(language).then((locale) => {
      if (!cancelled) setAntdLocale(locale)
    })
    return () => {
      cancelled = true
    }
  }, [language, i18n.language])

  return (
    <ConfigProvider
      direction={languageMeta[language].direction}
      locale={antdLocale}
      theme={themeForMode(mode)}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  )
}

export default App
