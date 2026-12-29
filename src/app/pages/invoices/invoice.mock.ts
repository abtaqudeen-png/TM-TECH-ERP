// بيانات وهمية واقعية معزولة للفواتير: أصناف ووحدات ومخازن وفواتير بداية
// تُستبدل بخدمات الباك إند عند الربط دون تغيير الشاشة.
import type { Invoice, InvoiceItem, InvoiceLine } from './invoice.types'
import type { NamedOption } from '../journal-entries/journal.types'

export const invoiceUnits: NamedOption[] = [
  { id: 'piece', nameKey: 'invoices.units.piece' },
  { id: 'box', nameKey: 'invoices.units.box' },
  { id: 'carton', nameKey: 'invoices.units.carton' },
  { id: 'kg', nameKey: 'invoices.units.kg' },
]

export const invoiceWarehouses: NamedOption[] = [
  { id: 'main', nameKey: 'invoices.warehouses.main' },
  { id: 'east', nameKey: 'invoices.warehouses.east' },
  { id: 'returns', nameKey: 'invoices.warehouses.returns' },
]

export const invoiceItems: InvoiceItem[] = [
  { id: 'item-rice', code: 'ITM-001', barcode: '628100100001', nameKey: 'invoices.items.rice', unitId: 'kg', salePrice: 6.5, purchasePrice: 5, accountId: 'salesRevenue' },
  { id: 'item-oil', code: 'ITM-002', barcode: '628100100002', nameKey: 'invoices.items.oil', unitId: 'piece', salePrice: 18, purchasePrice: 14, accountId: 'salesRevenue' },
  { id: 'item-sugar', code: 'ITM-003', barcode: '628100100003', nameKey: 'invoices.items.sugar', unitId: 'kg', salePrice: 4.25, purchasePrice: 3.4, accountId: 'salesRevenue' },
  { id: 'item-tea', code: 'ITM-004', barcode: '628100100004', nameKey: 'invoices.items.tea', unitId: 'box', salePrice: 32, purchasePrice: 25, accountId: 'salesRevenue' },
  { id: 'item-milk', code: 'ITM-005', barcode: '628100100005', nameKey: 'invoices.items.milk', unitId: 'carton', salePrice: 54, purchasePrice: 44, accountId: 'salesRevenue' },
  { id: 'item-detergent', code: 'ITM-006', barcode: '628100100006', nameKey: 'invoices.items.detergent', unitId: 'piece', salePrice: 21, purchasePrice: 16, accountId: 'salesRevenue' },
]

let seq = 0
function line(partial: Partial<InvoiceLine>): InvoiceLine {
  seq += 1
  return {
    id: `mock-invoice-line-${seq}`,
    quantity: 0,
    unitPrice: 0,
    discountPercent: 0,
    taxPercent: 15,
    barcode: '',
    expiryDate: '',
    serialNo: '',
    notes: '',
    ...partial,
  }
}

function invoice(partial: Partial<Invoice> & Pick<Invoice, 'id' | 'kind' | 'number' | 'lines'>): Invoice {
  return {
    date: '2026-12-28',
    dueDate: '',
    paymentType: 'credit',
    currency: 'SAR',
    warehouseId: 'main',
    reference: '',
    description: '',
    notes: '',
    invoiceDiscount: 0,
    defaultTaxPercent: 15,
    paidAmount: 0,
    status: 'draft',
    ...partial,
  }
}

export const initialInvoices: Invoice[] = [
  invoice({
    id: 'sales-1001', kind: 'sales', number: 'SI-1001', date: '2026-12-20',
    partyId: 'cust-noor', paymentType: 'credit', reference: 'INV-501',
    description: 'invoices.mock.salesNoor', status: 'posted',
    lines: [
      line({ accountId: 'salesRevenue', itemId: 'item-rice', unitId: 'kg', quantity: 1000, unitPrice: 6.5, barcode: '628100100001' }),
      line({ accountId: 'salesRevenue', itemId: 'item-oil', unitId: 'piece', quantity: 194, unitPrice: 18, discountPercent: 0, barcode: '628100100002' }),
    ],
  }),
  invoice({
    id: 'sales-1002', kind: 'sales', number: 'SI-1002', date: '2026-12-27',
    partyId: 'cust-safa', paymentType: 'cash', reference: 'POS-77',
    description: 'invoices.mock.salesSafa', status: 'draft', paidAmount: 500,
    lines: [
      line({ accountId: 'salesRevenue', itemId: 'item-tea', unitId: 'box', quantity: 20, unitPrice: 32, discountPercent: 5, barcode: '628100100004' }),
      line({ accountId: 'salesRevenue', itemId: 'item-sugar', unitId: 'kg', quantity: 100, unitPrice: 4.25, barcode: '628100100003' }),
    ],
  }),
  invoice({
    id: 'purchase-2001', kind: 'purchase', number: 'PI-2001', date: '2026-12-22',
    partyId: 'supp-atlas', paymentType: 'credit', reference: 'PINV-77',
    description: 'invoices.mock.purchaseAtlas', status: 'draft',
    lines: [
      line({ accountId: 'inventory', itemId: 'item-rice', unitId: 'kg', quantity: 1000, unitPrice: 5, barcode: '628100100001' }),
      line({ accountId: 'inventory', itemId: 'item-milk', unitId: 'carton', quantity: 50, unitPrice: 44, discountPercent: 2, barcode: '628100100005' }),
    ],
  }),
  invoice({
    id: 'purchase-2002', kind: 'purchase', number: 'PI-2002', date: '2026-12-25',
    partyId: 'supp-delta', paymentType: 'cash', reference: 'PINV-90',
    description: 'invoices.mock.purchaseDelta', status: 'posted', paidAmount: 3680,
    lines: [
      line({ accountId: 'inventory', itemId: 'item-detergent', unitId: 'piece', quantity: 200, unitPrice: 16, barcode: '628100100006' }),
    ],
  }),
]
