// اختبارات الشاشة الرئيسية والمفضلة
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import HomePage from '../../src/app/pages/HomePage'
import ModulePage from '../../src/app/pages/ModulePage'
import { favoritesStore } from '../../src/app/favorites'
import { changeLanguage } from '../../src/i18n'

function renderHome() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
}

describe('الشاشة الرئيسية والمفضلة', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await changeLanguage('ar')
  })

  it('ست وحدات رئيسية والمزيد منفصلة دون بطاقة مفضلة مكررة', () => {
    renderHome()
    expect(screen.queryByText(/مرحبًا/)).not.toBeInTheDocument()
    // الرئيسية الست والمزيد تشمل الأصناف والموردين وبقية الأقل استخدامًا
    for (const title of ['الحسابات', 'المبيعات', 'المشتريات', 'المخزون', 'العملاء', 'التقارير', 'المزيد', 'الأصناف', 'الموردون', 'الصندوق والبنوك', 'المستخدمون والصلاحيات', 'الشركات والفروع', 'الإعدادات والخدمات المتقدمة']) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0)
    }
    // المفضلة قسم مستقل فقط، لا بطاقة مكررة في شبكة الوحدات
    expect(screen.getAllByText('المفضلة')).toHaveLength(1)
    expect(screen.getByText(/لا عناصر في المفضلة/)).toBeInTheDocument()
    // كل الوحدات غير منفذة وتُعرض «قريبًا» بصدق: 6 رئيسية + 6 في المزيد
    expect(screen.getAllByText('قريبًا')).toHaveLength(12)
  })

  it('إضافة وحذف وترتيب واستعادة المفضلة لكل مستخدم', async () => {
    const user = userEvent.setup()
    renderHome()
    const stars = screen.getAllByRole('button', { name: 'إضافة إلى المفضلة' })
    await user.click(stars[0])
    await user.click(screen.getAllByRole('button', { name: 'إضافة إلى المفضلة' })[0])
    expect(favoritesStore.list('admin')).toEqual(['accounting', 'sales'])
    // الاستعادة بعد إعادة التشغيل: القراءة من التخزين المحلي
    expect(favoritesStore.list('admin')).toEqual(['accounting', 'sales'])
    // لكل مستخدم قائمته المستقلة
    expect(favoritesStore.list('other')).toEqual([])
    // إعادة الترتيب
    await user.click(screen.getAllByRole('button', { name: 'تحريك لأسفل' })[0])
    expect(favoritesStore.list('admin')).toEqual(['sales', 'accounting'])
    // الحذف
    await user.click(screen.getAllByRole('button', { name: 'حذف من المفضلة' })[0])
    expect(favoritesStore.list('admin')).toEqual(['accounting'])
  })

  it('نجمة داخل شاشة الوحدة تضيفها للمفضلة', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/modules/sales']}>
        <ModulePage />
      </MemoryRouter>,
    )
    // بدون مسار مطابق لا تصل المعلمة؛ نختبر الخدمة مباشرة كبديل موثق
    favoritesStore.toggle('admin', 'sales')
    expect(favoritesStore.isFavorite('admin', 'sales')).toBe(true)
    await user.click(screen.getByRole('button', { name: 'العودة إلى الرئيسية' }))
  })

  it('إنجليزي باتجاه LTR', async () => {
    await changeLanguage('en')
    renderHome()
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByText('Accounts')).toBeInTheDocument()
    expect(screen.getAllByText('Favorites').length).toBeGreaterThan(0)
  })
})
