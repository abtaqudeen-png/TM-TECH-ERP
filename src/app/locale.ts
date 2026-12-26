// لغات Ant Design الرسمية لكل لغة مدعومة
// تُحمَّل عند الحاجة فقط مع لغة الواجهة الحالية، فلا تُحمَّل الثماني معًا
import type { Locale } from 'antd/es/locale'

import type { SupportedLanguage } from '../i18n/languages'

const antdLocaleLoaders: Record<
  SupportedLanguage,
  () => Promise<{ default: Locale }>
> = {
  ar: () => import('antd/locale/ar_EG'),
  en: () => import('antd/locale/en_US'),
  fr: () => import('antd/locale/fr_FR'),
  tr: () => import('antd/locale/tr_TR'),
  de: () => import('antd/locale/de_DE'),
  es: () => import('antd/locale/es_ES'),
  hi: () => import('antd/locale/hi_IN'),
  'zh-CN': () => import('antd/locale/zh_CN'),
}

// جلب لغة Ant Design المقابلة للغة الواجهة الحالية
export async function loadAntdLocale(
  language: SupportedLanguage,
): Promise<Locale> {
  const localeModule = await antdLocaleLoaders[language]()
  return localeModule.default
}
