// أنواع شاشة القيود اليومية
// ملاحظة مستقبلية: هذه الأنواع هي عقد الواجهة مع المحرك المحاسبي،
// وعند ربط Backend تُستبدل البيانات الوهمية بخدمات API دون تغيير الشاشة.

export type JournalEntryType = 'daily' | 'opening' | 'adjustment' | 'reversal'
export type JournalEntryStatus = 'draft' | 'posted' | 'cancelled'

// نوع جهة ملف القيد المستمر: عميل أو مورد أو مندوب أو حساب أو جهة عامة أو بلا جهة
export type JournalPartyType =
  | 'general'
  | 'customer'
  | 'supplier'
  | 'representative'
  | 'account'
  | 'entity'

export interface ChartAccount {
  id: string
  code: string
  // اسم الحساب بمفتاح ترجمة حتى يظهر بلغة الواجهة
  nameKey: string
  // الحساب الأب للتجميع فقط، ولا يُرحَّل إليه مباشرة
  postable: boolean
}

export interface JournalParty {
  id: string
  type: Exclude<JournalPartyType, 'general' | 'account'>
  nameKey: string
}

export interface NamedOption {
  id: string
  nameKey: string
}

// ملف القيد المستمر (Flexible Journal Ledger): ملف تنظيمي فقط،
// ليس بديلًا عن القيد المحاسبي المتوازن؛ يحتوي قيودًا مستقلة كلٌّ منها متوازن
export interface JournalFile {
  id: string
  code: string
  titleKey?: string
  title?: string
  partyType: JournalPartyType
  partyId?: string
  // فترة نشاط الملف من تاريخ إلى تاريخ يحددها المستخدم عند الإنشاء
  periodFrom?: string
  periodTo?: string
  // الحساب المرتبط بالملف من دليل الحسابات، ويجمع الملف قيوده وحركاته
  accountId?: string
  createdAt: string
}

// مصدر حركة الملف: الملف ليس خاصًا بالقيود اليومية،
// فعند بناء صفحة الفواتير لاحقًا تُدخل الفاتورة اسم الملف أو رقمه
// فتظهر هنا كحركة له وعليه دون تغيير نموذج الملف
export type FileMovementSource =
  | 'journal'
  | 'salesInvoice'
  | 'purchaseInvoice'
  | 'voucher'
  | 'other'

// حركة خارجية على ملف مصدرها شاشة أخرى (فاتورة أو سند...)،
// بينما حركات القيود اليومية تُشتق من القيود نفسها
export interface FileMovement {
  id: string
  fileId: string
  sourceType: Exclude<FileMovementSource, 'journal'>
  sourceNumber: string
  date: string
  description: string
  reference: string
  accountId?: string
  debit: number
  credit: number
  status: JournalEntryStatus
}

// عرض موحد لحركة داخل ملف مهما كان مصدرها
export interface LedgerMovement {
  id: string
  fileId: string
  sourceType: FileMovementSource
  sourceNumber: string
  date: string
  description: string
  reference: string
  accountId?: string
  debit: number
  credit: number
  status: JournalEntryStatus
  // القيد اليومي الأصلي إن كان المصدر قيدًا، ليُفتح ويُعدَّل من الملف نفسه
  entry?: JournalEntry
}

export interface JournalLine {
  id: string
  accountId?: string
  description: string
  debit: number
  credit: number
  customerId?: string
  supplierId?: string
  representativeId?: string
  branchId?: string
  costCenterId?: string
  projectId?: string
  invoiceNo: string
  paymentMethod?: string
  reference: string
  notes: string
  // ربط الحركة بأكثر من جهة عند الحاجة
  partyIds: string[]
}

export type AuditAction =
  | 'created'
  | 'updated'
  | 'posted'
  | 'cancelled'
  | 'copied'
  | 'reversed'
  | 'corrected'

export interface AuditRecord {
  id: string
  action: AuditAction
  userKey: string
  at: string
  note?: string
}

export interface JournalEntry {
  id: string
  number: string
  // ربط القيد بملف اختياري: يختاره المستخدم من قائمة منسدلة أو يتركه بلا ملف
  fileId?: string
  date: string
  type: JournalEntryType
  description: string
  reference: string
  attachments: string[]
  status: JournalEntryStatus
  lines: JournalLine[]
  audit: AuditRecord[]
  // تجهيز العملات المتعددة مستقبلًا: العملة الأساسية وسعر الصرف فقط حاليًا
  currency: string
  exchangeRate: number
  reversalOf?: string
  correctedFrom?: string
}

export interface FiscalPeriod {
  id: string
  label: string
  from: string
  to: string
  closed: boolean
}

// صلاحيات واجهاتية تجريبية حتى ربط نظام الصلاحيات الحقيقي
export interface JournalPermissions {
  editNumber: boolean
  cancel: boolean
  post: boolean
}
