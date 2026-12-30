// اختبارات قبول فواتير المبيعات والمشتريات: منطق وواجهة وكيبورد وربط ملف
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import KeyboardLayer from '../../src/app/KeyboardLayer'
import PurchaseInvoicesPage from '../../src/app/pages/invoices/PurchaseInvoicesPage'
import SalesInvoicesPage from '../../src/app/pages/invoices/SalesInvoicesPage'
import { initialInvoices } from '../../src/app/pages/invoices/invoice.mock'
import {
  invoiceColumnDefs,
  loadInvoiceColumnPreferences,
  saveInvoiceColumnPreferences,
} from '../../src/app/pages/invoices/invoice.columns'
import {
  effectiveLineFileId,
  emptyInvoiceLine,
  invoiceLineAmounts,
  invoiceTotals,
  newInvoice,
  stripEmptyInvoiceLines,
  validateInvoice,
} from '../../src/app/pages/invoices/invoice.service'
import {
  loadInvoices,
  saveInvoices,
} from '../../src/app/pages/invoices/invoice.storage'
import {
  invoiceMovements,
  syncInvoiceMovements,
} from '../../src/app/pages/invoices/invoice.bridge'
import { loadJournalData } from '../../src/app/pages/journal-entries/journal.storage'
import { changeLanguage } from '../../src/i18n'

function salesInvoice() {
  const invoice = newInvoice(initialInvoices, 'sales')
  invoice.partyId = 'cust-noor'
  invoice.date = '2026-12-28'
  invoice.lines = [
    {
      ...emptyInvoiceLine(),
      accountId: 'salesRevenue',
      itemId: 'item-rice',
      unitId: 'kg',
      quantity: 100,
      unitPrice: 10,
      discountPercent: 10,
      taxPercent: 15,
    },
    {
      ...emptyInvoiceLine(),
      accountId: 'salesRevenue',
      itemId: 'item-oil',
      unitId: 'piece',
      quantity: 10,
      unitPrice: 20,
      taxPercent: 15,
    },
  ]
  invoice.invoiceDiscount = 100
  invoice.paidAmount = 500
  return invoice
}

describe('منطق الفواتير', () => {
  it('حساب إجمالي وخصم سطر وخصم فاتورة وضريبة وصافي وباقي', () => {
    const invoice = salesInvoice()
    // سطر1: 1000 -10% =900، سطر2: 200، المجموع 1100
    expect(invoiceLineAmounts(invoice.lines[0])).toMatchObject({
      gross: 1000,
      discount: 100,
      taxable: 900,
      tax: 135,
      total: 1035,
    })
    const totals = invoiceTotals(invoice)
    expect(totals.gross).toBe(1200)
    expect(totals.lineDiscount).toBe(100)
    expect(totals.subtotal).toBe(1100)
    expect(totals.invoiceDiscount).toBe(100)
    // ضريبة 15% على 1000 بعد خصم الفاتورة
    expect(totals.tax).toBe(150)
    expect(totals.net).toBe(1150)
    expect(totals.remaining).toBe(650)
    expect(validateInvoice(invoice, initialInvoices)).toEqual([])
  })

  it('فاتورة جديدة بسطرين فارغين، والفارغة لا تُحفظ، وبلا أصناف تُمنع', () => {
    const fresh = newInvoice(initialInvoices, 'purchase')
    expect(fresh.lines).toHaveLength(2)
    expect(fresh.currency).toBe('SAR')
    expect(validateInvoice(fresh, initialInvoices)).toContain(
      'invoices.errors.noLines',
    )
    const invoice = salesInvoice()
    invoice.lines = [...invoice.lines, emptyInvoiceLine(), emptyInvoiceLine()]
    expect(stripEmptyInvoiceLines(invoice).lines).toHaveLength(2)
  })

  it('فاتورة مشتريات تحسب وتتحقق برقمها الخاص', () => {
    const invoice = newInvoice(initialInvoices, 'purchase')
    expect(invoice.number).toBe('PI-2003')
    invoice.partyId = 'supp-atlas'
    invoice.lines = [
      {
        ...emptyInvoiceLine(),
        accountId: 'inventory',
        itemId: 'item-rice',
        unitId: 'kg',
        quantity: 200,
        unitPrice: 5,
        taxPercent: 15,
      },
    ]
    expect(invoiceTotals(invoice).net).toBe(1150)
    expect(validateInvoice(invoice, initialInvoices)).toEqual([])
  })

  it('عمود ملف السطر يعتمد لحركته إن اختلف عن ملف الرأس وتظهر في ملفه', () => {
    const invoice = salesInvoice()
    invoice.fileId = 'file-general'
    invoice.lines[0].fileId = 'file-noor'
    // السطر الثاني بلا ملف خاص يتبع ملف الرأس
    expect(effectiveLineFileId(invoice, invoice.lines[0])).toBe('file-noor')
    expect(effectiveLineFileId(invoice, invoice.lines[1])).toBe('file-general')
    const movements = invoiceMovements(invoice)
    expect(movements).toHaveLength(2)
    expect(movements[0]).toMatchObject({
      fileId: 'file-noor',
      sourceType: 'salesInvoice',
      sourceNumber: invoice.number,
      debit: 1035,
      credit: 0,
    })
    expect(movements[1].fileId).toBe('file-general')
    // المزامنة تكتب الحركات في حفظ القيود دون تكرار عند إعادة الحفظ
    syncInvoiceMovements([invoice])
    syncInvoiceMovements([invoice])
    const stored = loadJournalData().movements.filter((m) =>
      m.id.startsWith('invoice-movement:'),
    )
    expect(stored).toHaveLength(2)
    expect(stored.some((m) => m.fileId === 'file-noor')).toBe(true)
  })

  it('بقاء فاتورة بعد إعادة التحميل من الحفظ التجريبي', () => {
    const invoice = salesInvoice()
    saveInvoices([...initialInvoices, invoice])
    const loaded = loadInvoices()
    expect(loaded.find((i) => i.id === invoice.id)?.number).toBe(invoice.number)
  })

  it('تخصيص أعمدة الفاتورة يحفظ الإخفاء والترتيب وعمود الملف قابل للإخفاء', () => {
    const prefs = loadInvoiceColumnPreferences('sales')
    const changed = [...prefs].reverse().map((p) =>
      p.id === 'file' || p.id === 'item' ? { ...p, visible: false } : p,
    )
    saveInvoiceColumnPreferences('sales', changed)
    const loaded = loadInvoiceColumnPreferences('sales')
    expect(loaded[0].id).toBe(changed[0].id)
    expect(loaded.find((p) => p.id === 'file')?.visible).toBe(false)
    // العمود الأساسي لا يُخفى
    expect(loaded.find((p) => p.id === 'item')?.visible).toBe(true)
  })
})

describe('واجهة الفواتير والكيبورد', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await changeLanguage('ar')
  })

  function renderSales(withKeyboard = false) {
    return render(
      <MemoryRouter>
        {withKeyboard && <KeyboardLayer />}
        <SalesInvoicesPage />
      </MemoryRouter>,
    )
  }

  it('قائمة مبيعات بالبحث والفلاتر والإجماليات، والبحث يصفّي', async () => {
    const user = userEvent.setup()
    renderSales()
    expect(screen.getByText('SI-1001')).toBeInTheDocument()
    expect(screen.getByText('SI-1002')).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText(/ابحث برقم الفاتورة/), 'SI-1002')
    expect(await screen.findByText('SI-1002')).toBeInTheDocument()
    expect(screen.queryByText('SI-1001')).not.toBeInTheDocument()
  })

  it('قائمة مشتريات وفتح فاتورة منها', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <PurchaseInvoicesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('PI-2001')).toBeInTheDocument()
    await user.click(screen.getByText('PI-2001'))
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    expect(screen.queryByText('معاينة القيد المحاسبي المتولد')).not.toBeInTheDocument()
  })

  it('لا زر إضافة سطر في فاتورة المبيعات وEnter وTab وحدهما يفتحان سطرًا', async () => {
    const user = userEvent.setup()
    const { container } = renderSales()
    await user.click(screen.getByRole('button', { name: /فاتورة مبيعات جديدة/ }))
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /إضافة سطر/ }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Tab ينتقل من خلية لخلية/)).not.toBeInTheDocument()
    const rows = () => container.querySelectorAll('.app-editable-grid tbody tr')
    expect(rows()).toHaveLength(2)
    const cellInput = (row: number, col: number) =>
      container.querySelector<HTMLElement>(
        `[data-grid-row="${row}"][data-grid-col="${col}"] input`,
      )!
    // Enter في قائمة منسدلة مغلقة (الحساب) ينزل لنفس العمود بالسطر التالي
    cellInput(0, 0).focus()
    fireEvent.keyDown(cellInput(0, 0), { key: 'Enter' })
    expect(rows()).toHaveLength(2)
    expect(document.activeElement).toBe(cellInput(1, 0))
    // عمود الكمية رابع عمود ظاهر، وEnter في خلية وسطى ينزل دون فتح سطر
    cellInput(0, 3).focus()
    fireEvent.keyDown(cellInput(0, 3), { key: 'Enter' })
    expect(rows()).toHaveLength(2)
    expect(document.activeElement).toBe(cellInput(1, 3))
    // Enter في آخر سطر يفتح سطرًا جديدًا وينتقل إليه بنفس العمود
    fireEvent.keyDown(cellInput(1, 3), { key: 'Enter' })
    expect(rows()).toHaveLength(3)
    expect(document.activeElement).toBe(cellInput(2, 3))
    // Tab في آخر خلية بآخر عمود يفتح سطرًا وينتقل لأول خلية فيه
    const lastCol = container.querySelectorAll('[data-grid-row="2"]').length - 1
    cellInput(2, lastCol).focus()
    fireEvent.keyDown(cellInput(2, lastCol), { key: 'Tab' })
    expect(rows()).toHaveLength(4)
    expect(document.activeElement).toBe(cellInput(3, 0))
  })

  it('لا زر إضافة سطر في فاتورة المشتريات والملاحظات باقية بمكانها', async () => {
    const user = userEvent.setup()
    // إظهار الملاحظات بالتخصيص دون نقلها من موضعها المعتمد بين المسلسل ومركز التكلفة
    const ids = invoiceColumnDefs.map((def) => def.id)
    expect(ids.indexOf('notes')).toBe(ids.indexOf('serial') + 1)
    expect(ids.indexOf('notes')).toBe(ids.indexOf('costCenter') - 1)
    saveInvoiceColumnPreferences(
      'purchase',
      loadInvoiceColumnPreferences('purchase').map((pref) =>
        pref.id === 'notes' ? { ...pref, visible: true } : pref,
      ),
    )
    const { container } = render(
      <MemoryRouter>
        <PurchaseInvoicesPage />
      </MemoryRouter>,
    )
    await user.click(
      screen.getByRole('button', { name: /فاتورة مشتريات جديدة/ }),
    )
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /إضافة سطر/ }),
    ).not.toBeInTheDocument()
    expect(container.querySelectorAll('.app-editable-grid tbody tr')).toHaveLength(2)
    const headers = Array.from(
      container.querySelectorAll('.app-editable-grid thead th'),
    ).map((th) => th.textContent)
    expect(headers.indexOf('الملاحظات')).toBeGreaterThan(
      headers.indexOf('ملف القيد'),
    )
    expect(headers.indexOf('الملاحظات')).toBe(headers.length - 2)
  })

  it('تخصيص الأعمدة يخفي عمود ملف القيد ويحفظه', async () => {
    const user = userEvent.setup()
    renderSales()
    await user.click(screen.getByRole('button', { name: /فاتورة مبيعات جديدة/ }))
    await user.click(screen.getByRole('button', { name: /تخصيص الأعمدة/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('checkbox', { name: 'ملف القيد' }))
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد' }))
    expect(
      loadInvoiceColumnPreferences('sales').find((p) => p.id === 'file')
        ?.visible,
    ).toBe(false)
  })

  it('مسار كامل بالكيبورد فقط: بحث وفتح بالأسهم وEnter ثم Esc رجوع', async () => {
    const user = userEvent.setup()
    const { container } = renderSales(true)
    const search = screen.getByPlaceholderText(/ابحث برقم الفاتورة/)
    search.focus()
    await user.keyboard('SI-1002')
    expect(await screen.findByText('SI-1002')).toBeInTheDocument()
    const row = container.querySelector<HTMLElement>('[data-invoice-row]')!
    row.focus()
    await user.keyboard('{ArrowDown}{ArrowUp}{Enter}')
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(await screen.findByText('SI-1002')).toBeInTheDocument()
  })

  it('مسار كيبورد: Alt+N إنشاء وملء سطر وحفظ F9 دون ماوس', async () => {
    const user = userEvent.setup()
    const { container } = renderSales(true)
    screen.getByPlaceholderText(/ابحث برقم الفاتورة/).focus()
    await user.keyboard('{Alt>}n{/Alt}')
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    // اختيار العميل بالكيبورد من القائمة المنسدلة المركزة تلقائيًا
    await user.keyboard('النور')
    // خيار العميل صار برقمه من صفحة العملاء والموردين: CUS-001 — الاسم
    expect(await screen.findByText(/CUS-001 — شركة النور التجارية/)).toBeInTheDocument()
    await user.keyboard('{ArrowDown}')
    fireEvent.keyDown(document.activeElement!, { key: 'Enter', keyCode: 13, which: 13 })
    // اختيار صنف السطر الأول
    const itemSelect = container.querySelector<HTMLElement>(
      '[data-grid-row="0"][data-grid-col="1"] input',
    )!
    itemSelect.focus()
    await user.keyboard('أرز')
    expect(await screen.findByText(/أرز بسمتي/)).toBeInTheDocument()
    await user.keyboard('{ArrowDown}')
    fireEvent.keyDown(document.activeElement!, { key: 'Enter', keyCode: 13, which: 13 })
    // كمية السطر الأول بالكيبورد
    const quantity = container.querySelector<HTMLInputElement>(
      '[data-grid-row="0"][data-grid-col="3"] input',
    )!
    quantity.focus()
    await user.keyboard('{Control>}a{/Control}10')
    await user.keyboard('{F9}')
    expect(await screen.findByText(/حُفظت الفاتورة كمسودة/)).toBeInTheDocument()
    expect(loadInvoices().some((i) => i.number === 'SI-1003')).toBe(true)
  })

  it('قائمة المبيعات: عبارة واحدة وملخص فارغ قبل البحث ويظهر بعده وتاريخ من–إلى', async () => {
    const user = userEvent.setup()
    const { container } = renderSales()
    expect(screen.getByText('بحث وتعديل فواتير المبيعات')).toBeInTheDocument()
    // مثالان وهميان فقط وملخص فارغ قبل أي بحث
    expect(initialInvoices.filter((i) => i.kind === 'sales')).toHaveLength(2)
    expect(screen.queryByText(/ملخص القائمة/)).not.toBeInTheDocument()
    // مكون التاريخ المشترك بصيغة من – إلى
    expect(container.querySelector('.app-date-range')).not.toBeNull()
    expect(screen.getByLabelText('من تاريخ')).toBeInTheDocument()
    expect(screen.getByLabelText('إلى تاريخ')).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText(/ابحث برقم الفاتورة/), 'SI-1002')
    expect(await screen.findByText(/ملخص القائمة/)).toBeInTheDocument()
  })

  it('نموذج مبيعات: رقم غير قابل للتعديل والمخزن فقط ولا معاينة قيد وملخص مختصر', async () => {
    const user = userEvent.setup()
    const { container } = renderSales()
    await user.click(screen.getByRole('button', { name: /فاتورة مبيعات جديدة/ }))
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    const number = screen.getByDisplayValue('SI-1003')
    expect(number).toBeDisabled()
    expect(screen.queryByText('المخزن الموحد')).not.toBeInTheDocument()
    expect(screen.queryByText('مخزن السطر')).not.toBeInTheDocument()
    expect(screen.getAllByText('المخزن').length).toBeGreaterThan(0)
    expect(
      screen.queryByText('معاينة القيد المحاسبي المتولد'),
    ).not.toBeInTheDocument()
    // ملخص مختصر بلا تفاصيل زائدة، وحفظ واعتماد باقيان
    expect(container.querySelector('.invoice-totals-compact')).not.toBeNull()
    expect(screen.queryByText('خصومات الأسطر')).not.toBeInTheDocument()
    expect(screen.queryByText('المجموع قبل خصم الفاتورة')).not.toBeInTheDocument()
    expect(screen.getByText('الصافي')).toBeInTheDocument()
    expect(screen.getByText('المدفوع')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /حفظ كمسودة/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /اعتماد وترحيل/ }),
    ).toBeInTheDocument()
  })

  it('المشتريات بنفس التعديلات مع هيئتها من الموردين', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter>
        <PurchaseInvoicesPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('بحث وتعديل فواتير المشتريات')).toBeInTheDocument()
    expect(initialInvoices.filter((i) => i.kind === 'purchase')).toHaveLength(2)
    expect(screen.queryByText(/ملخص القائمة/)).not.toBeInTheDocument()
    expect(container.querySelector('.app-date-range')).not.toBeNull()
    await user.type(screen.getByPlaceholderText(/ابحث برقم الفاتورة/), 'PI-2001')
    expect(await screen.findByText(/ملخص القائمة/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /فاتورة مشتريات جديدة/ }))
    expect(await screen.findByText('أصناف الفاتورة')).toBeInTheDocument()
    expect(screen.getByDisplayValue('PI-2003')).toBeDisabled()
    expect(screen.getByText('المورد')).toBeInTheDocument()
    expect(screen.queryByText('المخزن الموحد')).not.toBeInTheDocument()
    expect(screen.queryByText('مخزن السطر')).not.toBeInTheDocument()
    expect(screen.queryByText('معاينة القيد المحاسبي المتولد')).not.toBeInTheDocument()
    expect(container.querySelector('.invoice-totals-compact')).not.toBeNull()
    expect(screen.getByRole('button', { name: /حفظ كمسودة/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /اعتماد وترحيل/ })).toBeInTheDocument()
  })
})
