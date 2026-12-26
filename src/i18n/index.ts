// إدارة الترجمة مركزيًا عبر i18next وreact-i18next
// ملفات اللغات تُحمَّل عند الحاجة فقط (Dynamic Import) فلا تُحمَّل
// في الذاكرة إلا لغة المستخدم الحالية واللغة الاحتياطية
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import {
  defaultLanguage,
  fallbackLanguage,
  isSupportedLanguage,
  languageMeta,
} from './languages'
import type { SupportedLanguage } from './languages'

// مفتاح حفظ لغة المستخدم محليًا على جهازه
export const languageStorageKey = 'tm-tech-erp-language'

// محمّلات ملفات الترجمة: كل لغة ملف منفصل يُجلب عند أول طلب لها فقط
const translationLoaders: Record<
  SupportedLanguage,
  () => Promise<{ default: Record<string, unknown> }>
> = {
  ar: () => import('./locales/ar.json'),
  en: () => import('./locales/en.json'),
  fr: () => import('./locales/fr.json'),
  tr: () => import('./locales/tr.json'),
  de: () => import('./locales/de.json'),
  es: () => import('./locales/es.json'),
  hi: () => import('./locales/hi.json'),
  'zh-CN': () => import('./locales/zh-CN.json'),
}

// قراءة اللغة المحفوظة سابقًا، والرجوع للعربية عند غيابها أو فسادها
export function getStoredLanguage(): SupportedLanguage {
  try {
    const stored = window.localStorage.getItem(languageStorageKey)
    return isSupportedLanguage(stored) ? stored : defaultLanguage
  } catch {
    return defaultLanguage
  }
}

// تطبيق اللغة والاتجاه على عنصر html لينعكسا على التخطيط كله
function applyDocumentLanguage(language: SupportedLanguage) {
  document.documentElement.lang = language
  document.documentElement.dir = languageMeta[language].direction
}

// تحميل حزمة ترجمة لغة واحدة وإضافتها إن لم تكن محمّلة بعد
async function loadTranslationBundle(language: SupportedLanguage) {
  if (i18n.hasResourceBundle(language, 'translation')) return
  const bundle = await translationLoaders[language]()
  i18n.addResourceBundle(language, 'translation', bundle.default, true, true)
}

let initPromise: Promise<typeof i18n> | null = null

// تهيئة i18next مرة واحدة بلغة المستخدم المحفوظة قبل أول عرض
export function initI18n(): Promise<typeof i18n> {
  if (initPromise) return initPromise

  initPromise = (async () => {
    const language = getStoredLanguage()

    await i18n.use(initReactI18next).init({
      lng: language,
      fallbackLng: fallbackLanguage,
      resources: {},
      interpolation: {
        // React يحمي من حقن HTML افتراضيًا، فلا حاجة لهروب إضافي
        escapeValue: false,
      },
      react: {
        // التحميل يدوي عند الحاجة، فلا تعليق للواجهة بانتظار الترجمة
        useSuspense: false,
      },
    })

    // لغة المستخدم والاحتياطية فقط؛ بقية اللغات عند اختيارها
    await loadTranslationBundle(language)
    if (language !== fallbackLanguage) {
      await loadTranslationBundle(fallbackLanguage)
    }
    applyDocumentLanguage(language)
    return i18n
  })()

  return initPromise
}

// تبديل اللغة: تحميل ترجمتها عند الحاجة، ثم الحفظ والاتجاه والتفعيل
export async function changeLanguage(
  language: SupportedLanguage,
): Promise<void> {
  await initI18n()
  await loadTranslationBundle(language)
  await i18n.changeLanguage(language)
  applyDocumentLanguage(language)
  try {
    window.localStorage.setItem(languageStorageKey, language)
  } catch {
    // تعذر الحفظ محليًا لا يمنع تبديل اللغة في الجلسة الحالية
  }
}

// اللغة الحالية مضمونة ضمن اللغات المدعومة
export function getCurrentLanguage(): SupportedLanguage {
  return isSupportedLanguage(i18n.language)
    ? i18n.language
    : defaultLanguage
}

export default i18n
