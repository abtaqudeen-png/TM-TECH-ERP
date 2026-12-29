// بيانات وهمية واقعية معزولة لشاشة القيود اليومية
// ملاحظة مستقبلية: تُستبدل هذه البيانات بخدمات Backend عند الربط،
// وتبقى الشاشة ومنطق التحقق كما هما.
import type {
  ChartAccount,
  FiscalPeriod,
  FileMovement,
  JournalEntry,
  JournalFile,
  JournalLine,
  JournalParty,
  NamedOption,
} from './journal.types'

// دليل حسابات مختصر: حسابات أب للتجميع وحسابات قابلة للترحيل
export const chartAccounts: ChartAccount[] = [
  { id: 'assets', code: '1000', nameKey: 'journal.accounts.assets', postable: false },
  { id: 'cash', code: '1010', nameKey: 'journal.accounts.cash', postable: true },
  { id: 'bank', code: '1020', nameKey: 'journal.accounts.bank', postable: true },
  { id: 'receivables', code: '1030', nameKey: 'journal.accounts.receivables', postable: true },
  { id: 'inventory', code: '1040', nameKey: 'journal.accounts.inventory', postable: true },
  { id: 'vatReceivable', code: '1050', nameKey: 'journal.accounts.vatReceivable', postable: true },
  { id: 'liabilities', code: '2000', nameKey: 'journal.accounts.liabilities', postable: false },
  { id: 'payables', code: '2010', nameKey: 'journal.accounts.payables', postable: true },
  { id: 'vatPayable', code: '2020', nameKey: 'journal.accounts.vatPayable', postable: true },
  { id: 'capital', code: '3010', nameKey: 'journal.accounts.capital', postable: true },
  { id: 'salesRevenue', code: '4010', nameKey: 'journal.accounts.salesRevenue', postable: true },
  { id: 'otherIncome', code: '4020', nameKey: 'journal.accounts.otherIncome', postable: true },
  { id: 'cogs', code: '5010', nameKey: 'journal.accounts.cogs', postable: true },
  { id: 'rentExpense', code: '5020', nameKey: 'journal.accounts.rentExpense', postable: true },
  { id: 'salariesExpense', code: '5030', nameKey: 'journal.accounts.salariesExpense', postable: true },
  { id: 'transportExpense', code: '5040', nameKey: 'journal.accounts.transportExpense', postable: true },
  { id: 'repCommission', code: '5050', nameKey: 'journal.accounts.repCommission', postable: true },
]

export const journalParties: JournalParty[] = [
  { id: 'cust-noor', type: 'customer', nameKey: 'journal.parties.custNoor' },
  { id: 'cust-safa', type: 'customer', nameKey: 'journal.parties.custSafa' },
  { id: 'supp-atlas', type: 'supplier', nameKey: 'journal.parties.suppAtlas' },
  { id: 'supp-delta', type: 'supplier', nameKey: 'journal.parties.suppDelta' },
  { id: 'rep-omar', type: 'representative', nameKey: 'journal.parties.repOmar' },
  { id: 'rep-sara', type: 'representative', nameKey: 'journal.parties.repSara' },
  { id: 'ent-landlord', type: 'entity', nameKey: 'journal.parties.landlord' },
]

export const branches: NamedOption[] = [
  { id: 'main', nameKey: 'journal.branches.main' },
  { id: 'east', nameKey: 'journal.branches.east' },
]

export const costCenters: NamedOption[] = [
  { id: 'sales-cc', nameKey: 'journal.costCenters.sales' },
  { id: 'ops-cc', nameKey: 'journal.costCenters.operations' },
  { id: 'admin-cc', nameKey: 'journal.costCenters.admin' },
]

export const projects: NamedOption[] = [
  { id: 'proj-a', nameKey: 'journal.projects.a' },
  { id: 'proj-b', nameKey: 'journal.projects.b' },
]

export const paymentMethods: NamedOption[] = [
  { id: 'cash', nameKey: 'journal.paymentMethods.cash' },
  { id: 'bankTransfer', nameKey: 'journal.paymentMethods.bankTransfer' },
  { id: 'card', nameKey: 'journal.paymentMethods.card' },
  { id: 'cheque', nameKey: 'journal.paymentMethods.cheque' },
]

// فترات مالية تجريبية: نوفمبر مقفلة وديسمبر مفتوحة
export const fiscalPeriods: FiscalPeriod[] = [
  { id: '2026-11', label: '2026-11', from: '2026-11-01', to: '2026-11-30', closed: true },
  { id: '2026-12', label: '2026-12', from: '2026-12-01', to: '2026-12-31', closed: false },
  { id: '2027-01', label: '2027-01', from: '2027-01-01', to: '2027-01-31', closed: false },
]

export const initialFiles: JournalFile[] = [
  { id: 'file-general', code: 'F-001', titleKey: 'journal.files.general', partyType: 'general', periodFrom: '2026-12-01', periodTo: '2026-12-31', accountId: 'cash', createdAt: '2026-12-01' },
  { id: 'file-noor', code: 'F-002', titleKey: 'journal.files.noor', partyType: 'customer', partyId: 'cust-noor', periodFrom: '2026-12-01', periodTo: '2026-12-31', accountId: 'receivables', createdAt: '2026-12-02' },
  { id: 'file-atlas', code: 'F-003', titleKey: 'journal.files.atlas', partyType: 'supplier', partyId: 'supp-atlas', periodFrom: '2026-12-01', periodTo: '2026-12-31', accountId: 'payables', createdAt: '2026-12-03' },
  { id: 'file-omar', code: 'F-004', titleKey: 'journal.files.omar', partyType: 'representative', partyId: 'rep-omar', periodFrom: '2026-12-01', periodTo: '2026-12-31', accountId: 'repCommission', createdAt: '2026-12-04' },
]

// حركات وهمية من مصادر غير القيود اليومية لإثبات شكل الملف الموحد:
// عند بناء صفحة الفواتير تُنشأ هذه الحركات من الفاتورة عند إدخال اسم الملف أو رقمه فيها
export const initialMovements: FileMovement[] = [
  {
    id: 'movement-inv-502', fileId: 'file-noor', sourceType: 'salesInvoice',
    sourceNumber: 'INV-502', date: '2026-12-27',
    description: 'journal.mockMovements.salesInvoiceNoor', reference: 'INV-502',
    accountId: 'receivables', debit: 5750, credit: 0, status: 'posted',
  },
  {
    id: 'movement-pinv-78', fileId: 'file-atlas', sourceType: 'purchaseInvoice',
    sourceNumber: 'PINV-78', date: '2026-12-25',
    description: 'journal.mockMovements.purchaseInvoiceAtlas', reference: 'PINV-78',
    accountId: 'payables', debit: 0, credit: 4200, status: 'posted',
  },
]

let lineSeq = 0
function line(partial: Partial<JournalLine>): JournalLine {
  lineSeq += 1
  return {
    id: `mock-line-${lineSeq}`,
    description: '',
    debit: 0,
    credit: 0,
    invoiceNo: '',
    reference: '',
    notes: '',
    partyIds: [],
    ...partial,
  }
}

function audit(action: JournalEntry['audit'][number]['action'], at: string) {
  return { id: `audit-${at}-${action}`, action, userKey: 'home.userName', at }
}

export const initialEntries: JournalEntry[] = [
  {
    id: 'entry-1001', number: 'JV-1001', fileId: 'file-noor', date: '2026-12-20',
    type: 'daily', description: 'journal.mockEntries.saleNoor', reference: 'INV-501',
    attachments: ['invoice-501.pdf'], status: 'posted', currency: 'SAR', exchangeRate: 1,
    lines: [
      line({ accountId: 'receivables', description: 'journal.mockEntries.saleNoorLine', debit: 11500, customerId: 'cust-noor', branchId: 'main', costCenterId: 'sales-cc', invoiceNo: 'INV-501', partyIds: ['cust-noor'] }),
      line({ accountId: 'salesRevenue', description: 'journal.mockEntries.saleNoorLine', credit: 10000, customerId: 'cust-noor', branchId: 'main', costCenterId: 'sales-cc', invoiceNo: 'INV-501' }),
      line({ accountId: 'vatPayable', description: 'journal.mockEntries.vatLine', credit: 1500, branchId: 'main' }),
    ],
    audit: [audit('created', '2026-12-20T09:00'), audit('posted', '2026-12-20T09:05')],
  },
  {
    id: 'entry-1002', number: 'JV-1002', fileId: 'file-noor', date: '2026-12-24',
    type: 'daily', description: 'journal.mockEntries.collectNoor', reference: 'RCV-88',
    attachments: [], status: 'posted', currency: 'SAR', exchangeRate: 1,
    lines: [
      line({ accountId: 'bank', description: 'journal.mockEntries.collectNoor', debit: 5000, customerId: 'cust-noor', paymentMethod: 'bankTransfer', reference: 'RCV-88', partyIds: ['cust-noor'] }),
      line({ accountId: 'receivables', description: 'journal.mockEntries.collectNoor', credit: 5000, customerId: 'cust-noor', invoiceNo: 'INV-501' }),
    ],
    audit: [audit('created', '2026-12-24T10:00'), audit('posted', '2026-12-24T10:02')],
  },
  {
    id: 'entry-1003', number: 'JV-1003', fileId: 'file-atlas', date: '2026-12-22',
    type: 'daily', description: 'journal.mockEntries.purchaseAtlas', reference: 'PINV-77',
    attachments: ['supplier-invoice.pdf'], status: 'draft', currency: 'SAR', exchangeRate: 1,
    lines: [
      line({ accountId: 'inventory', description: 'journal.mockEntries.purchaseAtlas', debit: 8000, supplierId: 'supp-atlas', branchId: 'east', invoiceNo: 'PINV-77', partyIds: ['supp-atlas'] }),
      line({ accountId: 'payables', description: 'journal.mockEntries.purchaseAtlas', credit: 8000, supplierId: 'supp-atlas', invoiceNo: 'PINV-77' }),
    ],
    audit: [audit('created', '2026-12-22T11:30')],
  },
  {
    id: 'entry-1004', number: 'JV-1004', fileId: 'file-omar', date: '2026-12-26',
    type: 'daily', description: 'journal.mockEntries.commissionOmar', reference: 'COM-12',
    attachments: [], status: 'draft', currency: 'SAR', exchangeRate: 1,
    lines: [
      line({ accountId: 'repCommission', description: 'journal.mockEntries.commissionOmar', debit: 1200, representativeId: 'rep-omar', costCenterId: 'sales-cc', partyIds: ['rep-omar', 'cust-noor'] }),
      line({ accountId: 'cash', description: 'journal.mockEntries.commissionOmar', credit: 1200, representativeId: 'rep-omar', paymentMethod: 'cash' }),
    ],
    audit: [audit('created', '2026-12-26T12:00')],
  },
  {
    id: 'entry-1005', number: 'JV-1005', fileId: 'file-general', date: '2026-12-01',
    type: 'opening', description: 'journal.mockEntries.opening', reference: 'OPEN-2026',
    attachments: [], status: 'posted', currency: 'SAR', exchangeRate: 1,
    lines: [
      line({ accountId: 'cash', description: 'journal.mockEntries.opening', debit: 20000, branchId: 'main' }),
      line({ accountId: 'bank', description: 'journal.mockEntries.opening', debit: 80000, branchId: 'main' }),
      line({ accountId: 'capital', description: 'journal.mockEntries.opening', credit: 100000, branchId: 'main' }),
    ],
    audit: [audit('created', '2026-12-01T08:00'), audit('posted', '2026-12-01T08:10')],
  },
  {
    id: 'entry-1006', number: 'JV-1006', fileId: 'file-general', date: '2026-11-15',
    type: 'daily', description: 'journal.mockEntries.rent', reference: 'RENT-11',
    attachments: [], status: 'cancelled', currency: 'SAR', exchangeRate: 1,
    lines: [
      line({ accountId: 'rentExpense', description: 'journal.mockEntries.rent', debit: 6000, costCenterId: 'admin-cc', partyIds: ['ent-landlord'] }),
      line({ accountId: 'cash', description: 'journal.mockEntries.rent', credit: 6000, paymentMethod: 'bankTransfer' }),
    ],
    audit: [audit('created', '2026-11-15T09:00'), audit('cancelled', '2026-11-16T09:00')],
  },
]
