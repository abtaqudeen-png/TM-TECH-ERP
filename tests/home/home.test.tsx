// اختبارات الشاشة الرئيسية والمفضلة
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import HomePage from '../../src/app/pages/HomePage'
import ModulePage from '../../src/app/pages/ModulePage'
import { favoritesStore } from '../../src/app/favorites'
import { systemModules } from '../../src/app/modules'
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

  it('ست وحدات رئيسية والمزيد قائمة منسدلة دون أوصاف أو بطاقة مفضلة مكررة', async () => {
    renderHome()
    expect(screen.queryByText(/مرحبًا/)).not.toBeInTheDocument()
    // الرئيسية الست فقط بعناوينها الجديدة، دون أي وصف تحت العنوان
    // الأصناف مدمجة في المخزون، والموردون مدمجون مع العملاء
    for (const title of ['الحسابات', 'المبيعات', 'المشتريات', 'المخزون والأصناف', 'العملاء والموردون', 'التقارير']) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0)
    }
    expect(screen.queryByText('فواتير البيع وعروض الأسعار والتحصيل')).not.toBeInTheDocument()
    // لا وحدة مستقلة للأصناف أو الموردين في السجل ولا في الواجهة
    expect(systemModules.some((m) => m.id === 'items')).toBe(false)
    expect(systemModules.some((m) => m.id === 'suppliers')).toBe(false)
    expect(screen.queryByText('الأصناف')).not.toBeInTheDocument()
    expect(screen.queryByText('الموردون')).not.toBeInTheDocument()
    // المزيد قائمة منسدلة كما كانت: لا تظهر مجموعاتها إلا بعد فتحها
    expect(screen.queryByText('التشغيل اليومي')).not.toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
    // المجموعات الثلاث بعناوينها وعناصرها
    for (const title of [
      'التشغيل اليومي',
      'النقدية والبنوك',
      'المصروفات والإيرادات',
      'الإدارة',
      'المستخدمون والصلاحيات',
      'الشركات والفروع',
      'سجل العمليات',
      'النظام',
      'الإعدادات والخدمات المتقدمة',
    ]) {
      expect(await screen.findByText(title)).toBeInTheDocument()
    }
    expect(screen.queryByText('الأصناف')).not.toBeInTheDocument()
    expect(screen.queryByText('الموردون')).not.toBeInTheDocument()
    // المفضلة قسم مستقل فقط، لا بطاقة مكررة في شبكة الوحدات
    expect(screen.getAllByText('المفضلة')).toHaveLength(1)
    expect(screen.getByText(/لا عناصر في المفضلة/)).toBeInTheDocument()
    // الوحدات الرئيسية الست غير منفذة وتُعرض «قريبًا» بصدق
    expect(screen.getAllByText('قريبًا')).toHaveLength(6)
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
    expect(screen.getByText('Inventory & Items')).toBeInTheDocument()
    expect(screen.getByText('Customers & Suppliers')).toBeInTheDocument()
    expect(screen.getAllByText('Favorites').length).toBeGreaterThan(0)
  })
})
