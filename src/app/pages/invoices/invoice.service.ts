// منطق الفواتير منفصلًا عن العرض: حسابات وتحقق وبحث ومعاينة قيد
// عند ربط الباك إند يعيد الخادم الحساب والتحقق نفسهما قبل الحفظ.
import { chartAccounts } from '../journal-entries/journal.mock'
import { nextId, todayIso } from '../journal-entries/journal.service'
import { invoiceItems } from './invoice.mock'
import type {
  Invoice,
  InvoiceKind,
  InvoiceLine,
  InvoiceTotals,
} from './invoice.types'

export const MIN_INVOICE_LINES = 2
// نسبة ضريبة افتراضية تجريبية معلنة وقابلة للتعديل في كل فاتورة وسطر،
// لا قاعدة ضريبية مفترضة؛ الاعتماد النهائي من مصدر رسمي ومراجعة المستخدم
export const DEMO_DEFAULT_TAX_PERCENT = 15

const round2 = (value: number) => Math.round(value * 100) / 100

export function emptyInvoiceLine(taxPercent = DEMO_DEFAULT_TAX_PERCENT): InvoiceLine {
  return {
    id: nextId('invoice-line'),
    quantity: 0,
    unitPrice: 0,
    discountPercent: 0,
    taxPercent,
    barcode: '',
    expiryDate: '',
    serialNo: '',
    notes: '',
  }
}

export function emptyInvoiceLines(
  count: number,
  taxPercent = DEMO_DEFAULT_TAX_PERCENT,
): InvoiceLine[] {
  return Array.from({ length: count }, () => emptyInvoiceLine(taxPercent))
}

// السطر الفارغ تمامًا يُتجاهل في الحساب والتحقق ولا يُحفظ
export function isEmptyInvoiceLine(line: InvoiceLine): boolean {
  return (
    !line.accountId &&
    !line.itemId &&
    !line.unitId &&
    !line.quantity &&
    !line.warehouseId &&
    !line.unitPrice &&
    !line.discountPercent &&
    !line.fileId &&
    !line.barcode.trim() &&
    !line.expiryDate &&
    !line.serialNo.trim() &&
    !line.notes.trim() &&
    !line.costCenterId &&
    !line.representativeId
  )
}

export function filledInvoiceLines(lines: InvoiceLine[]): InvoiceLine[] {
  return lines.filter((line) => !isEmptyInvoiceLine(line))
}

export function stripEmptyInvoiceLines(invoice: Invoice): Invoice {
  return { ...invoice, lines: filledInvoiceLines(invoice.lines) }
}

export function padInvoiceLines(invoice: Invoice): Invoice {
  if (invoice.lines.length >= MIN_INVOICE_LINES) return invoice
  return {
    ...invoice,
    lines: [
      ...invoice.lines,
      ...emptyInvoiceLines(
        MIN_INVOICE_LINES - invoice.lines.length,
        invoice.defaultTaxPercent,
      ),
    ],
  }
}

export function nextInvoiceNumber(invoices: Invoice[], kind: InvoiceKind): string {
  const prefix = kind === 'sales' ? 'SI' : 'PI'
  const base = kind === 'sales' ? 1000 : 2000
  const max = invoices
    .filter((invoice) => invoice.kind === kind)
    .reduce((acc, invoice) => {
      const num = Number(invoice.number.replace(/\D/g, ''))
      return Number.isFinite(num) ? Math.max(acc, num) : acc
    }, base)
  return `${prefix}-${max + 1}`
}

export function newInvoice(invoices: Invoice[], kind: InvoiceKind): Invoice {
  return {
    id: nextId(`${kind}-invoice`),
    kind,
    number: nextInvoiceNumber(invoices, kind),
    date: todayIso(),
    dueDate: '',
    paymentType: 'credit',
    currency: 'SAR',
    warehouseId: 'main',
    reference: '',
    description: '',
    notes: '',
    invoiceDiscount: 0,
    defaultTaxPercent: DEMO_DEFAULT_TAX_PERCENT,
    paidAmount: 0,
    status: 'draft',
    // الفاتورة الجديدة تبدأ بسطرين، وEnter وTab يفتحان أسطرًا جديدة
    lines: emptyInvoiceLines(MIN_INVOICE_LINES),
  }
}

export interface InvoiceLineAmounts {
  gross: number
  discount: number
  taxable: number
  tax: number
  total: number
}

export function invoiceLineAmounts(line: InvoiceLine): InvoiceLineAmounts {
  const gross = round2((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))
  const discount = round2(gross * ((Number(line.discountPercent) || 0) / 100))
  const taxable = round2(gross - discount)
  const tax = round2(taxable * ((Number(line.taxPercent) || 0) / 100))
  return { gross, discount, taxable, tax, total: round2(taxable + tax) }
}

export function invoiceTotals(invoice: Invoice): InvoiceTotals {
  const amounts = filledInvoiceLines(invoice.lines).map(invoiceLineAmounts)
  const gross = round2(amounts.reduce((sum, a) => sum + a.gross, 0))
  const lineDiscount = round2(amounts.reduce((sum, a) => sum + a.discount, 0))
  const subtotal = round2(gross - lineDiscount)
  const invoiceDiscount = Math.min(
    subtotal,
    Math.max(0, Number(invoice.invoiceDiscount) || 0),
  )
  // خصم الفاتورة الكاملة يوزع على الأسطر بنسبتها قبل حساب الضريبة
  const tax = round2(
    amounts.reduce((sum, a, index) => {
      const share = subtotal > 0 ? (invoiceDiscount * a.taxable) / subtotal : 0
      const rate = Number(filledInvoiceLines(invoice.lines)[index].taxPercent) || 0
      return sum + (a.taxable - share) * (rate / 100)
    }, 0),
  )
  const net = round2(subtotal - invoiceDiscount + tax)
  const paid = Math.max(0, Number(invoice.paidAmount) || 0)
  return {
    gross,
    lineDiscount,
    subtotal,
    invoiceDiscount: round2(invoiceDiscount),
    tax,
    net,
    paid: round2(paid),
    remaining: round2(net - paid),
  }
}

export type InvoiceValidationError =
  | 'invoices.errors.noParty'
  | 'invoices.errors.noDate'
  | 'invoices.errors.noLines'
  | 'invoices.errors.lineItem'
  | 'invoices.errors.lineQuantity'
  | 'invoices.errors.linePrice'
  | 'invoices.errors.lineAccountNotPostable'
  | 'invoices.errors.duplicateNumber'
  | 'invoices.errors.discountTooLarge'
  | 'invoices.errors.paidTooLarge'

export function validateInvoice(
  invoice: Invoice,
  allInvoices: Invoice[],
): InvoiceValidationError[] {
  const errors = new Set<InvoiceValidationError>()
  if (!invoice.partyId) errors.add('invoices.errors.noParty')
  if (!invoice.date) errors.add('invoices.errors.noDate')
  if (
    allInvoices.some(
      (other) =>
        other.id !== invoice.id &&
        other.kind === invoice.kind &&
        other.number.trim() === invoice.number.trim(),
    )
  ) {
    errors.add('invoices.errors.duplicateNumber')
  }
  const filled = filledInvoiceLines(invoice.lines)
  // منع حفظ فاتورة بلا أصناف ممتلئة
  if (filled.length === 0) errors.add('invoices.errors.noLines')
  for (const line of filled) {
    if (!line.itemId) errors.add('invoices.errors.lineItem')
    if (!(Number(line.quantity) > 0)) errors.add('invoices.errors.lineQuantity')
    if (!(Number(line.unitPrice) >= 0)) errors.add('invoices.errors.linePrice')
    const account = chartAccounts.find((a) => a.id === line.accountId)
    if (account && !account.postable) {
      errors.add('invoices.errors.lineAccountNotPostable')
    }
  }
  const totals = invoiceTotals(invoice)
  if ((Number(invoice.invoiceDiscount) || 0) > totals.subtotal) {
    errors.add('invoices.errors.discountTooLarge')
  }
  if (totals.paid > totals.net) errors.add('invoices.errors.paidTooLarge')
  return [...errors]
}

export function copyInvoice(invoice: Invoice, invoices: Invoice[]): Invoice {
  const copy: Invoice = {
    ...structuredClone(invoice),
    id: nextId(`${invoice.kind}-invoice`),
    number: nextInvoiceNumber(invoices, invoice.kind),
    date: todayIso(),
    status: 'draft',
    paidAmount: 0,
    lines: filledInvoiceLines(invoice.lines).map((line) => ({
      ...line,
      id: nextId('invoice-line'),
    })),
  }
  return padInvoiceLines(copy)
}

export interface InvoiceSearchContext {
  partyLabel: (partyId: string) => string
  itemLabel: (itemId: string) => string
  fileLabel: (fileId: string) => string
  text: (value: string) => string
}

export function searchInvoices(
  invoices: Invoice[],
  query: string,
  ctx: InvoiceSearchContext,
): Invoice[] {
  const q = query.trim().toLowerCase()
  if (!q) return invoices
  return invoices.filter((invoice) =>
    [
      invoice.number,
      invoice.reference,
      ctx.text(invoice.description),
      invoice.partyId ? ctx.partyLabel(invoice.partyId) : '',
      invoice.fileId ? ctx.fileLabel(invoice.fileId) : '',
      ...invoice.lines.flatMap((line) => [
        line.itemId ? ctx.itemLabel(line.itemId) : '',
        line.barcode,
        line.serialNo,
        line.fileId ? ctx.fileLabel(line.fileId) : '',
      ]),
    ]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
}

// ملف حركة السطر: ملف السطر إن اختير، وإلا ملف رأس الفاتورة
export function effectiveLineFileId(
  invoice: Invoice,
  line: InvoiceLine,
): string | undefined {
  return line.fileId ?? invoice.fileId
}

export interface AccountingPreviewLine {
  accountId: string
  descriptionKey: string
  debit: number
  credit: number
}

// معاينة القيد المحاسبي المتولد أسفل الفاتورة كما في مرجع المحيط،
// معاينة واجهاتية فقط دون ادعاء ترحيل حقيقي إلى دفتر الأستاذ
export function accountingPreview(invoice: Invoice): AccountingPreviewLine[] {
  const totals = invoiceTotals(invoice)
  const base = round2(totals.subtotal - totals.invoiceDiscount)
  if (invoice.kind === 'sales') {
    return [
      {
        accountId: invoice.paymentType === 'cash' ? 'cash' : 'receivables',
        descriptionKey: 'invoices.preview.salesParty',
        debit: totals.net,
        credit: 0,
      },
      {
        accountId: 'salesRevenue',
        descriptionKey: 'invoices.preview.salesRevenue',
        debit: 0,
        credit: base,
      },
      {
        accountId: 'vatPayable',
        descriptionKey: 'invoices.preview.salesTax',
        debit: 0,
        credit: totals.tax,
      },
    ].filter((line) => line.debit > 0 || line.credit > 0)
  }
  return [
    {
      accountId: 'inventory',
      descriptionKey: 'invoices.preview.purchaseInventory',
      debit: base,
      credit: 0,
    },
    {
      accountId: 'vatReceivable',
      descriptionKey: 'invoices.preview.purchaseTax',
      debit: totals.tax,
      credit: 0,
    },
    {
      accountId: invoice.paymentType === 'cash' ? 'cash' : 'payables',
      descriptionKey: 'invoices.preview.purchaseParty',
      debit: 0,
      credit: totals.net,
    },
  ].filter((line) => line.debit > 0 || line.credit > 0)
}

export function itemById(itemId?: string) {
  return invoiceItems.find((item) => item.id === itemId)
}

export function invoicesToCsv(
  invoices: Invoice[],
  label: (invoice: Invoice) => Record<string, string>,
): string {
  const rows = invoices.map(label)
  const headers = rows.length ? Object.keys(rows[0]) : []
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h] ?? '')).join(',')),
  ].join('\n')
}
