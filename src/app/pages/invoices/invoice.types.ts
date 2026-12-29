// أنواع شاشتي فواتير المبيعات والمشتريات
// عقد واجهة حتى ربط الباك إند؛ البيانات الحالية وهمية وحفظها تجريبي محلي.
export type InvoiceKind = 'sales' | 'purchase'
export type InvoiceStatus = 'draft' | 'posted' | 'cancelled'
export type InvoicePaymentType = 'cash' | 'credit'

export interface InvoiceItem {
  id: string
  code: string
  barcode: string
  nameKey: string
  unitId: string
  salePrice: number
  purchasePrice: number
  accountId: string
}

export interface InvoiceLine {
  id: string
  accountId?: string
  itemId?: string
  unitId?: string
  quantity: number
  // مخزن السطر اختياري؛ إن تُرك فارغًا اعتُمد مخزن رأس الفاتورة
  warehouseId?: string
  unitPrice: number
  // خصم السطر وضريبته نسبتان مئويتان قابلتان للتعديل في كل سطر
  discountPercent: number
  taxPercent: number
  // عمود ملف القيد داخل الجريد: ربط كل سطر اختياريًا بملف مستمر،
  // وإن اختلف عن ملف الرأس فملف السطر هو المعتمد لحركة هذا السطر
  fileId?: string
  barcode: string
  expiryDate: string
  serialNo: string
  notes: string
  costCenterId?: string
  representativeId?: string
}

export interface Invoice {
  id: string
  kind: InvoiceKind
  number: string
  date: string
  dueDate: string
  // عميل في المبيعات ومورد في المشتريات
  partyId?: string
  paymentType: InvoicePaymentType
  currency: string
  // المخزن الموحد في رأس الفاتورة
  warehouseId?: string
  // ملف القيد المستمر اختياريًا؛ أسطر بلا ملف خاص تتبع ملف الرأس
  fileId?: string
  reference: string
  description: string
  branchId?: string
  costCenterId?: string
  representativeId?: string
  notes: string
  // خصم على الفاتورة كاملة مبلغًا، ونسبة ضريبة افتراضية تجريبية
  // قابلة للتعديل تُطبق على الأسطر، دون افتراض قاعدة ضريبية معتمدة
  invoiceDiscount: number
  defaultTaxPercent: number
  paidAmount: number
  status: InvoiceStatus
  lines: InvoiceLine[]
}

export interface InvoiceTotals {
  gross: number
  lineDiscount: number
  subtotal: number
  invoiceDiscount: number
  tax: number
  net: number
  paid: number
  remaining: number
}
