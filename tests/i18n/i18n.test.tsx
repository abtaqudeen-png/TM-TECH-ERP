// اختبارات تعدد اللغات: التبديل والاتجاه والحفظ والتنسيقات المحلية
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import LanguageSwitcher from '../../src/components/i18n/LanguageSwitcher'
import i18n, {
  changeLanguage,
  getCurrentLanguage,
  getStoredLanguage,
  languageStorageKey,
} from '../../src/i18n'
import { formatCurrency, formatDate, formatNumber } from '../../src/i18n/format'
import { supportedLanguages } from '../../src/i18n/languages'

// إعادة العربية بعد كل اختبار حتى لا تتأثر بقية الاختبارات
afterEach(async () => {
  await changeLanguage('ar')
})

describe('تعدد اللغات', () => {
  it('يدعم ثماني لغات', () => {
    expect(supportedLanguages).toEqual([
      'ar',
      'en',
      'fr',
      'tr',
      'de',
      'es',
      'hi',
      'zh-CN',
    ])
  })

  it('يبدّل للفرنسية باتجاه LTR ويحفظ الاختيار محليًا', async () => {
    await changeLanguage('fr')

    expect(getCurrentLanguage()).toBe('fr')
    expect(i18n.t('nav.home')).toBe('Accueil')
    expect(document.documentElement.lang).toBe('fr')
    expect(document.documentElement.dir).toBe('ltr')
    expect(window.localStorage.getItem(languageStorageKey)).toBe('fr')
    // الاستعادة عند التشغيل تقرأ القيمة المحفوظة نفسها
    expect(getStoredLanguage()).toBe('fr')
  })

  it('يبدّل للتركية بترجمة فعلية ثم يعود للعربية RTL', async () => {
    await changeLanguage('tr')
    expect(i18n.t('common.confirm')).toBe('Onayla')
    expect(document.documentElement.dir).toBe('ltr')

    await changeLanguage('ar')
    expect(i18n.t('nav.home')).toBe('الرئيسية')
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('يحمّل ترجمات اللغات الأخرى عند طلبها', async () => {
    await changeLanguage('de')
    expect(i18n.t('nav.home')).toBe('Startseite')

    await changeLanguage('zh-CN')
    expect(i18n.t('nav.home')).toBe('首页')
  })

  it('يعرض مبدّل اللغة باللغة الحالية', async () => {
    await changeLanguage('en')
    render(<LanguageSwitcher />)

    expect(
      screen.getByRole('combobox', { name: 'Select language' }),
    ).toBeInTheDocument()
    expect(screen.getByText('English')).toBeInTheDocument()
  })

  it('ينسّق الأرقام والتواريخ والعملات محليًا', () => {
    expect(formatNumber(1234567.89, undefined, 'en')).toBe('1,234,567.89')
    expect(formatNumber(1234567.89, undefined, 'de')).toBe('1.234.567,89')
    expect(formatCurrency(100, 'USD', undefined, 'en')).toContain('$')
    expect(
      formatDate(new Date(2026, 11, 26), { dateStyle: 'medium' }, 'en'),
    ).toContain('2026')
  })
})
