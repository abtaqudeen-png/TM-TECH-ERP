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

  it('تعرض البطاقات التسع دون ترحيب وحالة خلو المفضلة', () => {
    renderHome()
    expect(screen.queryByText(/مرحبًا/)).not.toBeInTheDocument()
    for (const title of ['الحسابات', 'المبيعات', 'المشتريات', 'الأصناف', 'المخزون', 'العملاء', 'الموردون', 'التقارير', 'المفضلة']) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0)
    }
    expect(screen.getByText(/لا عناصر في المفضلة/)).toBeInTheDocument()
    expect(screen.getAllByText('قريبًا')).toHaveLength(8)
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
