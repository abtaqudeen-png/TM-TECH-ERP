// أعمدة جريد أسطر الفاتورة وتخصيصها لكل نوع فاتورة على حدة
// إضافة عمود مستقبلًا تكون بتعريف هنا وحقل في نوع السطر دون إعادة بناء الشاشة.
import type { InvoiceKind } from './invoice.types'

export type InvoiceColumnId =
  | 'account'
  | 'item'
  | 'unit'
  | 'quantity'
  | 'warehouse'
  | 'unitPrice'
  | 'discount'
  | 'tax'
  | 'total'
  | 'file'
  | 'barcode'
  | 'expiry'
  | 'serial'
  | 'notes'
  | 'costCenter'
  | 'representative'

export interface InvoiceColumnDef {
  id: InvoiceColumnId
  labelKey: string
  fixed: boolean
  defaultVisible: boolean
  defaultWidth: number
}

// الترتيب المعتمد: الحساب، الصنف، الوحدة قبل الكمية، مخزن السطر،
// سعر الوحدة، الخصم، الضريبة، الإجمالي، ثم ملف القيد والاختياريات
export const invoiceColumnDefs: InvoiceColumnDef[] = [
  { id: 'account', labelKey: 'journal.columns.account', fixed: true, defaultVisible: true, defaultWidth: 170 },
  { id: 'item', labelKey: 'invoices.columns.item', fixed: true, defaultVisible: true, defaultWidth: 185 },
  { id: 'unit', labelKey: 'invoices.columns.unit', fixed: true, defaultVisible: true, defaultWidth: 110 },
  { id: 'quantity', labelKey: 'invoices.columns.quantity', fixed: true, defaultVisible: true, defaultWidth: 110 },
  { id: 'warehouse', labelKey: 'invoices.columns.warehouse', fixed: false, defaultVisible: true, defaultWidth: 130 },
  { id: 'unitPrice', labelKey: 'invoices.columns.unitPrice', fixed: true, defaultVisible: true, defaultWidth: 120 },
  { id: 'discount', labelKey: 'invoices.columns.discountPercent', fixed: false, defaultVisible: true, defaultWidth: 100 },
  { id: 'tax', labelKey: 'invoices.columns.taxPercent', fixed: false, defaultVisible: true, defaultWidth: 100 },
  { id: 'total', labelKey: 'invoices.columns.lineTotal', fixed: true, defaultVisible: true, defaultWidth: 130 },
  // عمود ربط السطر بملف قيد معين، قابل للإظهار والإخفاء كغيره من الاختيارية
  { id: 'file', labelKey: 'journal.file', fixed: false, defaultVisible: true, defaultWidth: 165 },
  { id: 'barcode', labelKey: 'invoices.columns.barcode', fixed: false, defaultVisible: false, defaultWidth: 150 },
  { id: 'expiry', labelKey: 'invoices.columns.expiry', fixed: false, defaultVisible: false, defaultWidth: 140 },
  { id: 'serial', labelKey: 'invoices.columns.serial', fixed: false, defaultVisible: false, defaultWidth: 140 },
  { id: 'notes', labelKey: 'journal.columns.notes', fixed: false, defaultVisible: false, defaultWidth: 180 },
  { id: 'costCenter', labelKey: 'journal.columns.costCenter', fixed: false, defaultVisible: false, defaultWidth: 160 },
  { id: 'representative', labelKey: 'journal.columns.representative', fixed: false, defaultVisible: false, defaultWidth: 160 },
]

export interface InvoiceColumnPreference {
  id: InvoiceColumnId
  visible: boolean
  width: number
}

const storageKey = (kind: InvoiceKind) => `tm-tech-invoice-columns-${kind}`

export function defaultInvoiceColumnPreferences(): InvoiceColumnPreference[] {
  return invoiceColumnDefs.map((def) => ({
    id: def.id,
    visible: def.defaultVisible,
    width: def.defaultWidth,
  }))
}

export function loadInvoiceColumnPreferences(
  kind: InvoiceKind,
): InvoiceColumnPreference[] {
  try {
    const raw = localStorage.getItem(storageKey(kind))
    if (!raw) return defaultInvoiceColumnPreferences()
    const parsed = JSON.parse(raw) as InvoiceColumnPreference[]
    const known = new Map(invoiceColumnDefs.map((d) => [d.id, d]))
    const valid = parsed.filter((p) => known.has(p.id))
    for (const def of invoiceColumnDefs) {
      if (!valid.some((p) => p.id === def.id)) {
        valid.push({ id: def.id, visible: def.defaultVisible, width: def.defaultWidth })
      }
    }
    return valid.map((p) => ({
      ...p,
      visible: known.get(p.id)?.fixed ? true : p.visible,
      width: Math.min(420, Math.max(80, Number(p.width) || known.get(p.id)!.defaultWidth)),
    }))
  } catch {
    return defaultInvoiceColumnPreferences()
  }
}

export function saveInvoiceColumnPreferences(
  kind: InvoiceKind,
  prefs: InvoiceColumnPreference[],
): void {
  try {
    localStorage.setItem(storageKey(kind), JSON.stringify(prefs))
  } catch {
    // التخزين غير متاح: التخصيص يعمل في الجلسة فقط
  }
}

export function invoiceColumnDef(id: InvoiceColumnId): InvoiceColumnDef {
  return invoiceColumnDefs.find((d) => d.id === id)!
}
