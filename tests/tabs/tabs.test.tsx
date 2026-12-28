// اختبارات تبويبات الصفحات والبحث الظاهر في الرئيسية
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, RouterProvider, createMemoryRouter, useLocation } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import AppLayout from '../../src/app/layout/AppLayout'
import HomeSearch from '../../src/app/pages/home/HomeSearch'
import { closeTab, isTabbablePath, loadTabs, openTab } from '../../src/app/tabs'
import { changeLanguage } from '../../src/i18n'

function LocationProbe() {
  const location = useLocation()
  return <div>المسار:{location.pathname}</div>
}

describe('تبويبات الصفحات المفتوحة', () => {
  beforeEach(async () => {
    localStorage.clear()
    await changeLanguage('ar')
  })

  it('فتح دون تكرار وإغلاق ينتقل لأقرب تبويب والرئيسية لا تُغلق', () => {
    let paths = openTab(['/'], '/modules/sales')
    paths = openTab(paths, '/modules/sales')
    paths = openTab(paths, '/shortcuts/pointOfSale')
    expect(paths).toEqual(['/', '/modules/sales', '/shortcuts/pointOfSale'])
    const closed = closeTab(paths, '/modules/sales', '/modules/sales')
    expect(closed.nextActive).toBe('/shortcuts/pointOfSale')
    expect(closeTab(paths, '/', '/').paths).toEqual(paths)
    expect(isTabbablePath('/modules/unknown')).toBe(false)
    expect(isTabbablePath('/login')).toBe(false)
  })

  it('التبويبات تُحفظ وتُستعاد والرئيسية أولًا دائمًا', () => {
    localStorage.setItem(
      'tm-tech-erp-open-tabs',
      JSON.stringify(['/modules/sales', '/bad', '/']),
    )
    expect(loadTabs()).toEqual(['/', '/modules/sales'])
  })

  it('التنقل يفتح تبويبات والتبديل والإغلاق يعملان في الواجهة', async () => {
    const user = userEvent.setup()
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: (
            <>
              <AppLayout />
              <LocationProbe />
            </>
          ),
          children: [
            { index: true, element: <div /> },
            { path: 'modules/:moduleId', element: <div /> },
            { path: 'shortcuts/:shortcutId', element: <div /> },
          ],
        },
      ],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)
    // الرئيسية تبويب ثابت بلا زر إغلاق
    expect(await screen.findByRole('tab', { name: /الرئيسية/ })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /إغلاق الصفحة: الرئيسية/ }),
    ).not.toBeInTheDocument()
    // فتح المبيعات من بطاقتها
    await user.click(await screen.findByRole('button', { name: /المبيعات/ }))
    expect(await screen.findByRole('tab', { name: /المبيعات/ })).toBeInTheDocument()
    expect(screen.getByText('المسار:/modules/sales')).toBeInTheDocument()
    // الرجوع للرئيسية من تبويبها ثم إغلاق تبويب المبيعات
    await user.click(screen.getByRole('tab', { name: /الرئيسية/ }).querySelector('button')!)
    expect(screen.getByText('المسار:/')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: /إغلاق الصفحة: المبيعات/ }),
    )
    expect(screen.queryByRole('tab', { name: /المبيعات/ })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('tm-tech-erp-open-tabs')!)).toEqual(['/'])
  })

  it('التبديل مرارًا بين الرئيسية وسند قبض ونقطة بيع يبقي التبويبات الثلاثة وحالتها', async () => {
    const user = userEvent.setup()
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: (
            <>
              <AppLayout />
              <LocationProbe />
            </>
          ),
          children: [
            { index: true, element: <div /> },
            { path: 'modules/:moduleId', element: <div /> },
            { path: 'shortcuts/:shortcutId', element: <div /> },
          ],
        },
      ],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)
    const tabButton = (name: RegExp) =>
      screen.getByRole('tab', { name }).querySelector('button')!
    const expectThreeTabs = () => {
      expect(screen.getByRole('tab', { name: /الرئيسية/ })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /سند قبض/ })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: /نقطة بيع/ })).toBeInTheDocument()
      expect(screen.getAllByRole('tab')).toHaveLength(3)
    }

    // فتح سند قبض من بحث الرئيسية، وترك نص في مربع البحث حالةً للصفحة
    const search = await screen.findByPlaceholderText('ابحث عن شاشة أو وحدة…')
    await user.type(search, 'سند قبض')
    await user.click(await screen.findByRole('option', { name: /سند قبض/ }))
    expect(screen.getByText('المسار:/shortcuts/receiptVoucher')).toBeInTheDocument()

    // الرجوع للرئيسية لا يخفي تبويب سند قبض، وحالة البحث باقية
    await user.click(tabButton(/الرئيسية/))
    expect(screen.getByText('المسار:/')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /سند قبض/ })).toBeInTheDocument()
    // ترك نص في بحث الرئيسية حالةً للصفحة، والتبديل لا يضيّعه
    await user.type(
      screen.getByPlaceholderText('ابحث عن شاشة أو وحدة…'),
      'حالة محفوظة',
    )
    await user.click(tabButton(/سند قبض/))
    await user.click(tabButton(/الرئيسية/))
    expect(screen.getByPlaceholderText('ابحث عن شاشة أو وحدة…')).toHaveValue(
      'حالة محفوظة',
    )

    // فتح نقطة بيع بـ F1 لا يخفي سند قبض
    await user.keyboard('{F1}')
    expect(screen.getByText('المسار:/shortcuts/pointOfSale')).toBeInTheDocument()
    expectThreeTabs()

    // تبديل متكرر بين الثلاثة وبقاؤها كلها وحفظها محليًا
    for (const [name, path] of [
      [/سند قبض/, '/shortcuts/receiptVoucher'],
      [/الرئيسية/, '/'],
      [/نقطة بيع/, '/shortcuts/pointOfSale'],
      [/سند قبض/, '/shortcuts/receiptVoucher'],
      [/الرئيسية/, '/'],
    ] as const) {
      await user.click(tabButton(name))
      expect(screen.getByText(`المسار:${path}`)).toBeInTheDocument()
      expectThreeTabs()
    }
    expect(JSON.parse(localStorage.getItem('tm-tech-erp-open-tabs')!)).toEqual([
      '/',
      '/shortcuts/receiptVoucher',
      '/shortcuts/pointOfSale',
    ])
    expect(screen.getByPlaceholderText('ابحث عن شاشة أو وحدة…')).toHaveValue(
      'حالة محفوظة',
    )

    // إغلاق سند قبض بـ × يبقي الرئيسية ونقطة بيع
    await user.click(screen.getByRole('button', { name: /إغلاق الصفحة: سند قبض/ }))
    expect(screen.queryByRole('tab', { name: /سند قبض/ })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /الرئيسية/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /نقطة بيع/ })).toBeInTheDocument()
  })
})

describe('البحث الظاهر في الرئيسية', () => {
  beforeEach(async () => {
    await changeLanguage('ar')
  })

  it('كتابة كلمة تظهر النتائج تحت المربع والدخول منها بالضغط', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeSearch />
        <LocationProbe />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholderText('ابحث عن شاشة أو وحدة…')
    await user.type(input, 'سند')
    expect(await screen.findByRole('option', { name: /سند قبض/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /سند صرف/ })).toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: /سند صرف/ }))
    expect(screen.getByText('المسار:/shortcuts/paymentVoucher')).toBeInTheDocument()
  })

  it('بحث متسامح مع الهمزة والتاء المربوطة والأسهم وEnter', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeSearch />
        <LocationProbe />
      </MemoryRouter>,
    )
    const input = screen.getByPlaceholderText('ابحث عن شاشة أو وحدة…')
    await user.type(input, 'ارباح الاصناف')
    expect(await screen.findByRole('option', { name: /أرباح الأصناف/ })).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(screen.getByText('المسار:/shortcuts/itemProfits')).toBeInTheDocument()
  })
})

describe('قائمة المستخدم', () => {
  beforeEach(async () => {
    localStorage.clear()
    sessionStorage.clear()
    await changeLanguage('ar')
  })

  function renderLayout() {
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: (
            <>
              <AppLayout />
              <LocationProbe />
            </>
          ),
          children: [{ index: true, element: <div /> }],
        },
        { path: '/login', element: <div>شاشة الدخول</div> },
      ],
      { initialEntries: ['/'] },
    )
    return render(<RouterProvider router={router} />)
  }

  it('تسجيل الخروج بتأكيد يمسح الجلسة والتبويبات ويبقي تذكّرني', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem('tm-tech-erp-session-username', 'taqi')
    localStorage.setItem('tm-tech-erp-remembered-username', 'taqi')
    localStorage.setItem('tm-tech-erp-open-tabs', JSON.stringify(['/', '/modules/sales']))
    renderLayout()
    await user.click(await screen.findByRole('button', { name: /قائمة المستخدم/ }))
    await user.click(await screen.findByText('تسجيل الخروج'))
    expect(await screen.findByText('تسجيل الخروج؟')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))
    expect(await screen.findByText('شاشة الدخول')).toBeInTheDocument()
    expect(sessionStorage.getItem('tm-tech-erp-session-username')).toBeNull()
    expect(localStorage.getItem('tm-tech-erp-remembered-username')).toBe('taqi')
    expect(JSON.parse(localStorage.getItem('tm-tech-erp-open-tabs')!)).toEqual(['/'])
  })

  it('تبديل المستخدم يعود للدخول والاسم الحالي محفوظ للظهور فيها', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem('tm-tech-erp-session-username', 'taqi')
    renderLayout()
    await user.click(await screen.findByRole('button', { name: /قائمة المستخدم/ }))
    await user.click(await screen.findByText('تبديل المستخدم'))
    expect(await screen.findByText('شاشة الدخول')).toBeInTheDocument()
    expect(sessionStorage.getItem('tm-tech-erp-switch-username')).toBe('taqi')
  })
})
