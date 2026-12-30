// اختبارات قبول العملاء والموردين: منطق وواجهة وكيبورد وربط بالفواتير
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import KeyboardLayer from '../../src/app/KeyboardLayer'
import CustomersSuppliersPage from '../../src/app/pages/customers-suppliers/CustomersSuppliersPage'
import SalesInvoicesPage from '../../src/app/pages/invoices/SalesInvoicesPage'
import { initialParties } from '../../src/app/pages/customers-suppliers/party.mock'
import {
  newParty,
  nextPartyCode,
  partyStatement,
  searchParties,
  validateParty,
} from '../../src/app/pages/customers-suppliers/party.service'
import {
  loadPartiesData,
  savePartiesData,
} from '../../src/app/pages/customers-suppliers/party.storage'
import { invoicePartyOptions } from '../../src/app/pages/customers-suppliers/party.bridge'
import { initialInvoices } from '../../src/app/pages/invoices/invoice.mock'
import { changeLanguage } from '../../src/i18n'
import i18n from '../../src/i18n'

const nameOf = (p: (typeof initialParties)[number]) =>
  p.name.startsWith('journal.') || p.name.startsWith('parties.')
    ? i18n.t(p.name)
    : p.name

describe('منطق العملاء والموردين', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await changeLanguage('ar')
  })

  it('رقم تلقائي لكل نوع بعد أعلى رقم موجود', () => {
    expect(nextPartyCode(initialParties, 'customer')).toBe('CUS-004')
    expect(nextPartyCode(initialParties, 'supplier')).toBe('SUP-004')
  })

  it('بحث بالاسم والجوال والتصنيف متسامح مع الهمزات', () => {
    const labels = {
      name: nameOf,
      category: (p: (typeof initialParties)[number]) => p.categoryId ?? '',
      city: (p: (typeof initialParties)[number]) => p.city,
    }
    expect(searchParties(initialParties, 'النور', labels).map((p) => p.id)).toContain('cust-noor')
    expect(searchParties(initialParties, '0507654321', labels).map((p) => p.id)).toEqual(['supp-atlas'])
  })

  it('منع تكرار الاسم والجوال لنفس النوع وصيغ غير معقولة', () => {
    const dup = newParty(initialParties, 'customer')
    dup.name = 'شركة النور التجارية'
    dup.mobile = '0501234567'
    const errors = validateParty(dup, initialParties, nameOf)
    expect(errors).toContain('parties.errors.duplicateName')
    expect(errors).toContain('parties.errors.duplicateMobile')
    const bad = newParty(initialParties, 'supplier')
    bad.name = 'مورد جديد'
    bad.mobile = 'abc'
    bad.taxNumber = '123'
    expect(validateParty(bad, initialParties, nameOf)).toEqual(
      expect.arrayContaining(['parties.errors.mobileInvalid', 'parties.errors.taxInvalid']),
    )
  })

  it('كشف حساب عميل من فواتيره بمدين ودائن ورصيد', () => {
    const noor = initialParties.find((p) => p.id === 'cust-noor')!
    const lines = partyStatement(noor, initialInvoices, {
      opening: 'افتتاحي',
      invoice: (i) => i.number,
    })
    expect(lines).toHaveLength(1)
    expect(lines[0].debit).toBeGreaterThan(0)
    expect(lines[0].balance).toBe(lines[0].debit - lines[0].credit)
  })

  it('حفظ تجريبي يبقى بعد إعادة التحميل من التخزين', () => {
    const data = loadPartiesData()
    const party = newParty(data.parties, 'customer')
    party.name = 'عميل البقاء'
    savePartiesData({ ...data, parties: [party, ...data.parties] })
    expect(loadPartiesData().parties[0].name).toBe('عميل البقاء')
    expect(invoicePartyOptions(i18n.t, 'customer').map((o) => o.label).join()).toContain('عميل البقاء')
  })
})

describe('واجهة العملاء والموردين', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await changeLanguage('ar')
  })

  function renderPage(withKeyboard = false) {
    return render(
      <MemoryRouter>
        {withKeyboard && <KeyboardLayer />}
        <CustomersSuppliersPage />
      </MemoryRouter>,
    )
  }

  it('بحث وفرز وزر واحد أزرق إضافة عميل أو مورد بلا نصوص تعليمية', async () => {
    const user = userEvent.setup()
    renderPage()
    const addButton = screen.getByRole('button', { name: /إضافة عميل أو مورد/ })
    expect(addButton).toBeInTheDocument()
    expect(addButton.className).toContain('ant-btn-primary')
    expect(screen.queryByRole('button', { name: /^إضافة عميل \(Alt/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^إضافة مورد/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/حفظ تجريبي في هذا المتصفح/)).not.toBeInTheDocument()
    expect(screen.queryByText(/بحث وفرز العملاء والموردين وإضافة/)).not.toBeInTheDocument()
    // التصدير وإعادة التعيين داخل قائمة إجراءات لا أزرار ظاهرة
    expect(screen.queryByRole('button', { name: /تصدير CSV/ })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /إعادة تعيين البيانات التجريبية/ }),
    ).not.toBeInTheDocument()
    const actionsButton = screen
      .getAllByText('إجراءات')
      .map((element) => element.closest('button'))
      .find((button) => button && !button.classList.contains('ant-btn-icon-only'))!
    actionsButton.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText('تصدير CSV')).toBeInTheDocument()
    expect(screen.getByText('إعادة تعيين البيانات التجريبية')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.type(
      screen.getByPlaceholderText(/ابحث برقم أو اسم/),
      'أطلس',
    )
    expect(screen.getByText('مورد أطلس')).toBeInTheDocument()
    expect(screen.queryByText('شركة النور التجارية')).not.toBeInTheDocument()
  })

  it('إضافة عميل برقم تلقائي وواتساب وبقاؤه بعد إعادة إنشاء الشاشة', async () => {
    const user = userEvent.setup()
    const first = renderPage()
    await user.click(screen.getByRole('button', { name: /إضافة عميل أو مورد/ }))
    expect(screen.getByLabelText('الرقم')).toHaveValue('CUS-004')
    await user.type(screen.getByLabelText('الاسم'), 'عميل جديد للاختبار')
    await user.type(screen.getByLabelText('واتساب'), '0509998877')
    await user.click(screen.getByRole('button', { name: /حفظ/ }))
    expect(await screen.findByText('حُفظ الملف بنجاح')).toBeInTheDocument()
    first.unmount()
    renderPage()
    expect(screen.getByText('عميل جديد للاختبار')).toBeInTheDocument()
  })

  it('إضافة مورد من النموذج الموحد باختيار النوع وتعديل سابق وإيقاف من له حركات', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: /إضافة عميل أو مورد/ }))
    expect(screen.getByLabelText('الرقم')).toHaveValue('CUS-004')
    expect(screen.queryByRole('button', { name: 'كشف حساب' })).not.toBeInTheDocument()
    expect(screen.queryByText(/العملة من قائمة تجريبية/)).not.toBeInTheDocument()
    expect(screen.queryByText(/ترقيم شجرة الحسابات/)).not.toBeInTheDocument()
    await user.click(screen.getByLabelText('النوع'))
    await user.click(await screen.findByText('مورد', { selector: '.ant-select-item-option-content' }))
    expect(screen.getByLabelText('الرقم')).toHaveValue('SUP-004')
    await user.type(screen.getByLabelText('الاسم'), 'مورد جديد للاختبار')
    await user.click(screen.getByRole('button', { name: /حفظ/ }))
    expect(await screen.findByText('حُفظ الملف بنجاح')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'عودة للقائمة' }))
    const row = screen.getByText('مورد أطلس').closest('tr')!
    fireEvent.click(row)
    expect(screen.getByLabelText('الاسم')).toHaveValue('مورد أطلس')
    await user.click(screen.getByRole('button', { name: 'إيقاف' }))
    expect(await screen.findByText(/حركات، فيُوقف بدل حذفه/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تأكيد' }))
    await user.click(screen.getByRole('button', { name: 'عودة للقائمة' }))
    expect(screen.getAllByText('موقوف').length).toBeGreaterThan(0)
  })

  it('عميل جديد يظهر في قائمة فاتورة مبيعات', async () => {
    const data = loadPartiesData()
    const party = newParty(data.parties, 'customer')
    party.name = 'عميل الفاتورة الجديد'
    savePartiesData({ ...data, parties: [party, ...data.parties] })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <SalesInvoicesPage />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: /فاتورة مبيعات جديدة/ }))
    await user.click(screen.getByLabelText('العميل'))
    expect(await screen.findByText(/عميل الفاتورة الجديد/)).toBeInTheDocument()
  })

  it('مسار كيبورد: Alt+N يفتح النموذج الموحد وفيه النوع وEsc رجوع', async () => {
    const user = userEvent.setup()
    renderPage(true)
    await user.keyboard('{Alt>}n{/Alt}')
    expect(screen.getByLabelText('الرقم')).toHaveValue('CUS-004')
    expect(screen.getByLabelText('النوع')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.getByPlaceholderText(/ابحث برقم أو اسم/)).toBeInTheDocument()
  })
})
