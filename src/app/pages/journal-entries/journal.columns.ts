// تعريف أعمدة جدول الحركات وتخصيصها
// ملاحظة مستقبلية: إضافة حقل جديد تكون بإضافة تعريف هنا وحقل في نوع السطر،
// دون إعادة بناء الشاشة. التفضيلات تُحفظ محليًا فقط، لا البيانات المحاسبية.
export type JournalColumnId =
  | 'account'
  | 'description'
  | 'debit'
  | 'credit'
  | 'customer'
  | 'supplier'
  | 'representative'
  | 'parties'
  | 'branch'
  | 'costCenter'
  | 'project'
  | 'invoiceNo'
  | 'paymentMethod'
  | 'reference'
  | 'notes'

export interface JournalColumnDef {
  id: JournalColumnId
  labelKey: string
  // الأعمدة الأساسية ثابتة لا تُخفى
  fixed: boolean
  defaultVisible: boolean
  defaultWidth: number
}

export const journalColumnDefs: JournalColumnDef[] = [
  { id: 'account', labelKey: 'journal.columns.account', fixed: true, defaultVisible: true, defaultWidth: 220 },
  { id: 'description', labelKey: 'journal.columns.description', fixed: true, defaultVisible: true, defaultWidth: 220 },
  { id: 'debit', labelKey: 'journal.columns.debit', fixed: true, defaultVisible: true, defaultWidth: 130 },
  { id: 'credit', labelKey: 'journal.columns.credit', fixed: true, defaultVisible: true, defaultWidth: 130 },
  { id: 'customer', labelKey: 'journal.columns.customer', fixed: false, defaultVisible: true, defaultWidth: 170 },
  { id: 'supplier', labelKey: 'journal.columns.supplier', fixed: false, defaultVisible: false, defaultWidth: 170 },
  { id: 'representative', labelKey: 'journal.columns.representative', fixed: false, defaultVisible: false, defaultWidth: 170 },
  { id: 'parties', labelKey: 'journal.columns.parties', fixed: false, defaultVisible: false, defaultWidth: 200 },
  { id: 'branch', labelKey: 'journal.columns.branch', fixed: false, defaultVisible: true, defaultWidth: 150 },
  { id: 'costCenter', labelKey: 'journal.columns.costCenter', fixed: false, defaultVisible: false, defaultWidth: 160 },
  { id: 'project', labelKey: 'journal.columns.project', fixed: false, defaultVisible: false, defaultWidth: 150 },
  { id: 'invoiceNo', labelKey: 'journal.columns.invoiceNo', fixed: false, defaultVisible: true, defaultWidth: 130 },
  { id: 'paymentMethod', labelKey: 'journal.columns.paymentMethod', fixed: false, defaultVisible: false, defaultWidth: 150 },
  { id: 'reference', labelKey: 'journal.columns.reference', fixed: false, defaultVisible: false, defaultWidth: 130 },
  { id: 'notes', labelKey: 'journal.columns.notes', fixed: false, defaultVisible: false, defaultWidth: 180 },
]

export interface ColumnPreference {
  id: JournalColumnId
  visible: boolean
  width: number
}

const STORAGE_KEY = 'tm-tech-journal-columns'

export function defaultColumnPreferences(): ColumnPreference[] {
  return journalColumnDefs.map((def) => ({
    id: def.id,
    visible: def.defaultVisible,
    width: def.defaultWidth,
  }))
}

export function loadColumnPreferences(): ColumnPreference[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultColumnPreferences()
    const parsed = JSON.parse(raw) as ColumnPreference[]
    const known = new Map(journalColumnDefs.map((d) => [d.id, d]))
    const valid = parsed.filter((p) => known.has(p.id))
    // أعمدة جديدة مستقبلًا تظهر بتفضيلها الافتراضي دون كسر المحفوظ
    for (const def of journalColumnDefs) {
      if (!valid.some((p) => p.id === def.id)) {
        valid.push({ id: def.id, visible: def.defaultVisible, width: def.defaultWidth })
      }
    }
    return valid.map((p) => ({
      ...p,
      visible: known.get(p.id)?.fixed ? true : p.visible,
      width: Math.min(420, Math.max(90, Number(p.width) || known.get(p.id)!.defaultWidth)),
    }))
  } catch {
    return defaultColumnPreferences()
  }
}

export function saveColumnPreferences(prefs: ColumnPreference[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // التخزين غير متاح: التخصيص يعمل في الجلسة فقط
  }
}

export function columnDef(id: JournalColumnId): JournalColumnDef {
  return journalColumnDefs.find((d) => d.id === id)!
}
