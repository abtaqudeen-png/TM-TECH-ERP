// تعريف مركزي للغات المدعومة: الاتجاه واسم العرض ولغة التنسيق المحلي
// إضافة لغة جديدة تبدأ من هنا ثم ملف ترجمة في locales

export const supportedLanguages = [
  'ar',
  'en',
  'fr',
  'tr',
  'de',
  'es',
  'hi',
  'zh-CN',
] as const

export type SupportedLanguage = (typeof supportedLanguages)[number]

export interface LanguageMeta {
  // الاسم بلغته الأصلية كما يظهر في مبدّل اللغة
  nativeName: string
  // اتجاه الواجهة: العربية فقط من اليمين لليسار حاليًا
  direction: 'rtl' | 'ltr'
  // رمز اللغة المستخدم في تنسيقات Intl للأرقام والتواريخ والعملات
  intlLocale: string
}

export const languageMeta: Record<SupportedLanguage, LanguageMeta> = {
  ar: { nativeName: 'العربية', direction: 'rtl', intlLocale: 'ar-SA-u-nu-latn' }, // أرقام غربية كما في الأنظمة السعودية
  en: { nativeName: 'English', direction: 'ltr', intlLocale: 'en-US' },
  fr: { nativeName: 'Français', direction: 'ltr', intlLocale: 'fr-FR' },
  tr: { nativeName: 'Türkçe', direction: 'ltr', intlLocale: 'tr-TR' },
  de: { nativeName: 'Deutsch', direction: 'ltr', intlLocale: 'de-DE' },
  es: { nativeName: 'Español', direction: 'ltr', intlLocale: 'es-ES' },
  hi: { nativeName: 'हिन्दी', direction: 'ltr', intlLocale: 'hi-IN' },
  'zh-CN': { nativeName: '简体中文', direction: 'ltr', intlLocale: 'zh-CN' },
}

export const defaultLanguage: SupportedLanguage = 'ar'

// لغة احتياطية عند غياب مفتاح ترجمة في أي لغة
export const fallbackLanguage: SupportedLanguage = 'en'

export function isSupportedLanguage(
  value: string | null | undefined,
): value is SupportedLanguage {
  return (
    value != null &&
    (supportedLanguages as readonly string[]).includes(value)
  )
}
