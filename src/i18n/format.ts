// تنسيقات محلية للأرقام والتواريخ والعملات عبر Intl المدمجة في المتصفح
// تعتمد على لغة الواجهة الحالية، فلا مكتبات إضافية
import { getCurrentLanguage } from './index'
import { languageMeta } from './languages'
import type { SupportedLanguage } from './languages'

function intlLocale(language?: SupportedLanguage): string {
  return languageMeta[language ?? getCurrentLanguage()].intlLocale
}

// تنسيق رقم بفواصل وعلامات عشرية محلية
export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
  language?: SupportedLanguage,
): string {
  return new Intl.NumberFormat(intlLocale(language), options).format(value)
}

// تنسيق تاريخ بالتقويم والصيغة المحلية للغة الحالية
export function formatDate(
  value: Date | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
  language?: SupportedLanguage,
): string {
  return new Intl.DateTimeFormat(intlLocale(language), options).format(value)
}

// تنسيق مبلغ بعملة محددة ورمزها المحلي، مثل SAR أو USD
export function formatCurrency(
  value: number,
  currency: string,
  options?: Intl.NumberFormatOptions,
  language?: SupportedLanguage,
): string {
  return new Intl.NumberFormat(intlLocale(language), {
    style: 'currency',
    currency,
    ...options,
  }).format(value)
}
