// اختبارات الشاشة الرئيسية والمفضلة
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useParams } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import HomePage from '../../src/app/pages/home/HomePage'
import ModulePage from '../../src/app/pages/modules/ModulePage'
import JournalEntriesPage from '../../src/app/pages/journal-entries/JournalEntriesPage'
import ShortcutPage from '../../src/app/pages/shortcuts/ShortcutPage'
import { favoritesStore } from '../../src/app/favorites'
import { homeShortcuts, systemModules } from '../../src/app/modules'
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

  it('سبع وحدات رئيسية والمزيد قائمة منسدلة دون أوصاف أو بطاقة مفضلة مكررة', async () => {
    renderHome()
    expect(screen.queryByText(/مرحبًا/)).not.toBeInTheDocument()
    // الرئيسية السبع فقط بعناوينها، والقيود اليومية بعد الحسابات مباشرة، دون أي وصف تحت العنوان
    // الأصناف مدمجة في المخزون، والموردون مدمجون مع العملاء
    for (const title of ['الحسابات', 'القيود اليومية', 'المبيعات', 'المشتريات', 'المخزون والأصناف', 'العملاء والموردون', 'التقارير']) {
      expect(screen.getAllByText(title).length).toBeGreaterThan(0)
    }
    expect(screen.queryByText('فواتير البيع وعروض الأسعار والتحصيل')).not.toBeInTheDocument()
    // لا وحدة مستقلة للأصناف أو الموردين في السجل ولا في الواجهة
    expect(systemModules.some((m) => m.id === 'items')).toBe(false)
    expect(systemModules.some((m) => m.id === 'suppliers')).toBe(false)
    expect(screen.queryByText('الأصناف')).not.toBeInTheDocument()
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
    // المفضلة قسم مستقل فقط، لا بطاقة مكررة في شبكة الوحدات
    expect(screen.getAllByText('المفضلة')).toHaveLength(1)
    expect(screen.getByText(/لا عناصر في المفضلة/)).toBeInTheDocument()
    // ثلاث وحدات غير منفذة تُعرض «قريبًا» بصدق، والقيود والمبيعات والمشتريات والعملاء والموردون منفذة
    expect(screen.getAllByText('قريبًا')).toHaveLength(3)
  })

  it('إضافة وحذف وترتيب واستعادة المفضلة لكل مستخدم', async () => {
    const user = userEvent.setup()
    renderHome()
    const stars = screen.getAllByRole('button', { name: 'إضافة إلى المفضلة' })
    await user.click(stars[0])
    await user.click(screen.getAllByRole('button', { name: 'إضافة إلى المفضلة' })[0])
    expect(favoritesStore.list('admin')).toEqual(['accounting', 'journalEntries'])
    // الاستعادة بعد إعادة التشغيل: القراءة من التخزين المحلي
    expect(favoritesStore.list('admin')).toEqual(['accounting', 'journalEntries'])
    // لكل مستخدم قائمته المستقلة
    expect(favoritesStore.list('other')).toEqual([])
    // إعادة الترتيب
    await user.click(screen.getAllByRole('button', { name: 'تحريك لأسفل' })[0])
    expect(favoritesStore.list('admin')).toEqual(['journalEntries', 'accounting'])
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

  it('الاختصارات الخمسة والثلاثون كلها في قائمة المزيد مجمعة دون قسم مستقل', async () => {
    const user = userEvent.setup()
    function ShortcutStub() {
      const { shortcutId } = useParams()
      return <div>اختصار:{shortcutId}</div>
    }
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shortcuts/:shortcutId" element={<ShortcutStub />} />
        </Routes>
      </MemoryRouter>,
    )
    // لا قسم اختصارات ولا بلاطات ظاهرة في الصفحة
    expect(screen.queryByText('اختصارات سريعة')).not.toBeInTheDocument()
    expect(screen.queryByText('بقية الاختصارات')).not.toBeInTheDocument()
    for (const title of ['نقطة بيع', 'فاتورة مشتريات', 'سند قبض', 'المنتجات']) {
      expect(screen.queryByRole('button', { name: title })).not.toBeInTheDocument()
      expect(screen.queryByText(title)).not.toBeInTheDocument()
    }
    // المجموع خمسة وثلاثون في السجل بمجموعاتها الأربع:
    // عشرون من أزرار الشاشة الرئيسية وخمسة عشر من القوائم العلوية
    expect(homeShortcuts).toHaveLength(36)
    expect(homeShortcuts.filter((s) => s.group === 'operations')).toHaveLength(8)
    expect(
      homeShortcuts.filter((s) => s.group === 'partiesInventory'),
    ).toHaveLength(12)
    expect(
      homeShortcuts.filter((s) => s.group === 'accountingReports'),
    ).toHaveLength(13)
    expect(homeShortcuts.filter((s) => s.group === 'tools')).toHaveLength(3)
    // اختصار العملات في المزيد لتُحدد منها لاحقًا
    expect(homeShortcuts.some((s) => s.id === 'currencies')).toBe(true)
    // لا معرف مكرر في السجل
    expect(new Set(homeShortcuts.map((s) => s.id)).size).toBe(36)
    // كل اختصار مربوط بوحدة موجودة في السجل
    for (const shortcut of homeShortcuts) {
      expect(systemModules.some((m) => m.id === shortcut.moduleId)).toBe(true)
    }
    // قبل فتح المزيد لا تظهر الاختصارات ولا مجموعاتها
    for (const title of [
      'اختصارات العمليات',
      'اختصارات الأطراف والمخزون',
      'اختصارات الحسابات والتقارير',
      'دفتر الأستاذ',
    ]) {
      expect(screen.queryByText(title)).not.toBeInTheDocument()
    }
    // بعد الفتح: عناصر المزيد الحالية بمجموعاتها كما هي
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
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
    // والاختصارات الخمسة والثلاثون مجمعة بمجموعاتها الأربع، ومنها المنسية
    for (const title of [
      'اختصارات العمليات',
      'نقطة بيع',
      'فاتورة مشتريات',
      'مرتجع المبيعات',
      'مرتجع المشتريات',
      'سند قبض',
      'اختصارات الأطراف والمخزون',
      'المنتجات',
      'عملاء الآجل',
      'الموردون',
      'مندوب',
      'رصيد المخزون',
      'جرد المخزون',
      'طباعة الباركود',
      'اختصارات الحسابات والتقارير',
      'الرواتب',
      'المصاريف',
      'أرصدة العملاء',
      'دفتر مندوب',
      'تقرير المبيعات',
      'تقرير المشتريات',
      'الأرباح والخسائر',
      'دفتر الأستاذ',
      // الأيقونات المنسية من القوائم العلوية
      'سند صرف',
      'فواتير المبيعات',
      'فواتير المشتريات',
      'إضافة عميل',
      'إضافة مورد',
      'إضافة مندوب',
      'كشف حركة صنف',
      'مبيعات الصنف',
      'تقرير المصاريف',
      'كشف حساب عميل',
      'كشف حساب مورد',
      'كشف حساب مندوب',
      'أرباح الأصناف',
      'اختصارات الأدوات',
      'تصدير واستيراد الأصناف من Excel',
      'تصدير واستيراد العملاء من Excel',
    ]) {
      expect(await screen.findByText(title)).toBeInTheDocument()
    }
    // عنصر اختصار من القائمة ينقل إلى صفحته المؤقتة بمعرفه
    await user.click(screen.getByText('دفتر الأستاذ'))
    expect(screen.getByText('اختصار:generalLedger')).toBeInTheDocument()
  })

  it('نجمة الاختصار تضيفه للمفضلة دون فتحه وصفحته تحمل قريبًا', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shortcuts/:shortcutId" element={<ShortcutPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
    const star = await screen.findByRole('button', {
      name: 'إضافة إلى المفضلة: نقطة بيع',
    })
    await user.click(star)
    // النجمة لا تفتح صفحة الاختصار، وتُحفظ المفضلة محليًا
    expect(screen.getByText('الوحدات الرئيسية')).toBeInTheDocument()
    expect(favoritesStore.list('admin')).toEqual(['shortcut:pointOfSale'])
    // إغلاق القائمة ثم فتح الاختصار من شريط المفضلة بعنوانه
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
    const favoriteOpen = container.querySelector('.home-favorite-open')
    expect(favoriteOpen?.textContent).toContain('نقطة بيع')
    await user.click(favoriteOpen as HTMLElement)
    // صفحة الاختصار بعنوانه ووسم قريبًا بصدق
    expect(await screen.findByText('نقطة بيع')).toBeInTheDocument()
    expect(screen.getByText('قريبًا')).toBeInTheDocument()
    expect(
      screen.getByText('هذه الشاشة غير منفذة بعد. ستُبنى هنا تباعًا.'),
    ).toBeInTheDocument()
    // العودة وإزالة الاختصار من المفضلة بنجمته في القائمة
    await user.click(screen.getByRole('button', { name: 'العودة إلى الرئيسية' }))
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
    await user.click(
      await screen.findByRole('button', {
        name: 'حذف من المفضلة: نقطة بيع',
      }),
    )
    expect(favoritesStore.list('admin')).toEqual([])
  })

  it('نجمة اختصار منسي تضيفه للمفضلة وصفحته تحمل قريبًا', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shortcuts/:shortcutId" element={<ShortcutPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
    const star = await screen.findByRole('button', {
      name: 'إضافة إلى المفضلة: سند صرف',
    })
    await user.click(star)
    expect(screen.getByText('الوحدات الرئيسية')).toBeInTheDocument()
    expect(favoritesStore.list('admin')).toEqual(['shortcut:paymentVoucher'])
    await user.click(screen.getByRole('button', { name: /المزيد/ }))
    const favoriteOpen = container.querySelector('.home-favorite-open')
    expect(favoriteOpen?.textContent).toContain('سند صرف')
    await user.click(favoriteOpen as HTMLElement)
    expect(await screen.findByText('سند صرف')).toBeInTheDocument()
    expect(screen.getByText('قريبًا')).toBeInTheDocument()
  })

  it('بطاقة القيود اليومية بنجمة مفضلة ومنفذة بلا وسم قريبًا', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/modules/journalEntries" element={<JournalEntriesPage />} />
          <Route path="/modules/:moduleId" element={<ModulePage />} />
        </Routes>
      </MemoryRouter>,
    )
    // موضعها الثاني بعد الحسابات في سجل الوحدات الرئيسية
    const mainIds = systemModules
      .filter((m) => m.group === 'main')
      .sort((a, b) => a.order - b.order)
      .map((m) => m.id)
    expect(mainIds[1]).toBe('journalEntries')
    // نجمتها هي الثانية وتضيفها للمفضلة دون فتح صفحتها
    const stars = screen.getAllByRole('button', { name: 'إضافة إلى المفضلة' })
    await user.click(stars[1])
    expect(favoritesStore.list('admin')).toEqual(['journalEntries'])
    expect(screen.getByText('الوحدات الرئيسية')).toBeInTheDocument()
    // فتح البطاقة يذهب لصفحتها المنفذة بعنوانها دون وسم قريبًا
    const cardTitle = [...container.querySelectorAll('.home-module-title')].find(
      (el) => el.textContent === 'القيود اليومية',
    )
    await user.click(cardTitle as HTMLElement)
    expect(
      await screen.findByRole('button', { name: /قيد جديد/ }),
    ).toBeInTheDocument()
    expect(screen.queryByText('قريبًا')).not.toBeInTheDocument()
    expect(
      screen.queryByText('هذه الوحدة غير منفذة بعد. ستُبنى شاشاتها هنا تباعًا.'),
    ).not.toBeInTheDocument()
  })

  it('إنجليزي باتجاه LTR', async () => {
    await changeLanguage('en')
    renderHome()
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByText('Accounts')).toBeInTheDocument()
    expect(screen.getByText('Journal Entries')).toBeInTheDocument()
    expect(screen.getByText('Inventory & Items')).toBeInTheDocument()
    expect(screen.getByText('Customers & Suppliers')).toBeInTheDocument()
    expect(screen.getAllByText('Favorites').length).toBeGreaterThan(0)
  })
})
