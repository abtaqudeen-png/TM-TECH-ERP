// منطق القيود اليومية منفصلًا عن واجهة العرض
// ملاحظة مستقبلية: عند ربط Backend تبقى قواعد التحقق هنا للواجهة،
// ويعيد الخادم التحقق نفسه قبل الحفظ والترحيل.
import { chartAccounts, fiscalPeriods } from './journal.mock'
import type {
  AuditAction,
  FileMovement,
  JournalEntry,
  JournalFile,
  JournalLine,
  LedgerMovement,
} from './journal.types'

let seq = 1000
export function nextId(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now()}-${seq}`
}

export function emptyLine(): JournalLine {
  return {
    id: nextId('line'),
    description: '',
    debit: 0,
    credit: 0,
    invoiceNo: '',
    reference: '',
    notes: '',
    partyIds: [],
  }
}

// القيد الجديد يفتح بسطرين فقط، وEnter في آخر سطر يفتح سطرًا جديدًا برقم تالٍ
export const MIN_EDITOR_LINES = 2

export function emptyLines(count: number): JournalLine[] {
  return Array.from({ length: count }, () => emptyLine())
}

// السطر الفارغ تمامًا: لا حساب ولا مبلغ ولا أي تفصيل آخر؛ يُتجاهل ولا يُحفظ
export function isEmptyLine(line: JournalLine): boolean {
  return (
    !line.accountId &&
    !line.description.trim() &&
    !line.debit &&
    !line.credit &&
    !line.customerId &&
    !line.supplierId &&
    !line.representativeId &&
    !line.branchId &&
    !line.costCenterId &&
    !line.projectId &&
    !line.invoiceNo.trim() &&
    !line.paymentMethod &&
    !line.reference.trim() &&
    !line.notes.trim() &&
    line.partyIds.length === 0
  )
}

export function filledLines(lines: JournalLine[]): JournalLine[] {
  return lines.filter((line) => !isEmptyLine(line))
}

// نسخة الحفظ والترحيل: الأسطر الممتلئة فقط، دون الأسطر الفارغة الجاهزة للملء
export function stripEmptyLines(entry: JournalEntry): JournalEntry {
  return { ...entry, lines: filledLines(entry.lines) }
}

// نسخة المحرر: الأسطر المحفوظة كما هي، مكمّلة لسطرين إن نقصت
export function padEntryLines(entry: JournalEntry): JournalEntry {
  if (entry.lines.length >= MIN_EDITOR_LINES) return entry
  return {
    ...entry,
    lines: [...entry.lines, ...emptyLines(MIN_EDITOR_LINES - entry.lines.length)],
  }
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function nextEntryNumber(entries: JournalEntry[]): string {
  const max = entries.reduce((acc, entry) => {
    const num = Number(entry.number.replace(/\D/g, ''))
    return Number.isFinite(num) ? Math.max(acc, num) : acc
  }, 1000)
  return `JV-${max + 1}`
}

// ربط القيد الجديد بملف اختياري من القائمة المنسدلة
export function newEntry(entries: JournalEntry[], fileId?: string): JournalEntry {
  return {
    id: nextId('entry'),
    number: nextEntryNumber(entries),
    fileId,
    date: todayIso(),
    type: 'daily',
    description: '',
    reference: '',
    attachments: [],
    status: 'draft',
    lines: emptyLines(MIN_EDITOR_LINES),
    audit: [
      { id: nextId('audit'), action: 'created', userKey: 'home.userName', at: new Date().toISOString() },
    ],
    currency: 'SAR',
    exchangeRate: 1,
  }
}

export interface EntryTotals {
  debit: number
  credit: number
  difference: number
  balanced: boolean
}

export function entryTotals(entry: Pick<JournalEntry, 'lines'>): EntryTotals {
  const debit = entry.lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0)
  const credit = entry.lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0)
  const difference = Math.round((debit - credit) * 100) / 100
  return { debit, credit, difference, balanced: difference === 0 && debit > 0 }
}

// أخطاء التحقق بمفاتيح ترجمة حتى تظهر بلغة الواجهة
export type ValidationError =
  | 'journal.errors.noDescription'
  | 'journal.errors.noDate'
  | 'journal.errors.closedPeriod'
  | 'journal.errors.tooFewLines'
  | 'journal.errors.lineAccount'
  | 'journal.errors.lineAccountNotPostable'
  | 'journal.errors.lineBothSides'
  | 'journal.errors.lineZero'
  | 'journal.errors.duplicateLine'
  | 'journal.errors.unbalanced'
  | 'journal.errors.duplicateNumber'

export function periodForDate(date: string) {
  return fiscalPeriods.find((p) => date >= p.from && date <= p.to)
}

export function validateEntry(
  entry: JournalEntry,
  allEntries: JournalEntry[],
  forPosting: boolean,
): ValidationError[] {
  const errors = new Set<ValidationError>()
  if (!entry.description.trim()) errors.add('journal.errors.noDescription')
  if (!entry.date) errors.add('journal.errors.noDate')
  // الترحيل في فترة مقفلة ممنوع؛ المسودة تُحفظ مع التنبيه نفسه
  if (entry.date && periodForDate(entry.date)?.closed) {
    errors.add('journal.errors.closedPeriod')
  }
  if (
    allEntries.some(
      (other) => other.id !== entry.id && other.number.trim() === entry.number.trim(),
    )
  ) {
    errors.add('journal.errors.duplicateNumber')
  }
  // الأسطر الفارغة تمامًا خارج التحقق، والممتلئة جزئيًا تبقى خاضعة له
  const filled = filledLines(entry.lines)
  if (filled.length < 2) errors.add('journal.errors.tooFewLines')
  const seen = new Set<string>()
  for (const l of filled) {
    if (!l.accountId) errors.add('journal.errors.lineAccount')
    const account = chartAccounts.find((a) => a.id === l.accountId)
    if (account && !account.postable) {
      errors.add('journal.errors.lineAccountNotPostable')
    }
    if (l.debit > 0 && l.credit > 0) errors.add('journal.errors.lineBothSides')
    if (l.debit <= 0 && l.credit <= 0) errors.add('journal.errors.lineZero')
    // منع تكرار السطر نفسه: حساب وجهة ومبلغ متطابقون
    const key = [l.accountId, l.customerId, l.supplierId, l.representativeId, l.debit, l.credit].join('|')
    if (seen.has(key)) errors.add('journal.errors.duplicateLine')
    seen.add(key)
  }
  if (forPosting && !entryTotals(entry).balanced) {
    errors.add('journal.errors.unbalanced')
  }
  return [...errors]
}

// أخطاء تمنع حتى حفظ المسودة، وبقيتها تنبيهات حتى الترحيل
const blockingForDraft: ValidationError[] = [
  'journal.errors.duplicateNumber',
  'journal.errors.lineBothSides',
  'journal.errors.lineAccountNotPostable',
]

export function draftBlockingErrors(errors: ValidationError[]): ValidationError[] {
  return errors.filter((e) => blockingForDraft.includes(e))
}

export function withAudit(entry: JournalEntry, action: AuditAction): JournalEntry {
  return {
    ...entry,
    audit: [
      ...entry.audit,
      { id: nextId('audit'), action, userKey: 'home.userName', at: new Date().toISOString() },
    ],
  }
}

export function copyEntry(entry: JournalEntry, entries: JournalEntry[]): JournalEntry {
  const copy: JournalEntry = {
    ...structuredClone(entry),
    id: nextId('entry'),
    number: nextEntryNumber(entries),
    date: todayIso(),
    status: 'draft',
    reversalOf: undefined,
    correctedFrom: undefined,
    audit: [],
    lines: filledLines(entry.lines).map((l) => ({ ...l, id: nextId('line') })),
  }
  return padEntryLines(withAudit(copy, 'copied'))
}

// القيد العكسي: مسودة جديدة بقلب المدين والدائن، تُراجع ثم تُرحَّل
export function reverseEntry(entry: JournalEntry, entries: JournalEntry[]): JournalEntry {
  const reversed: JournalEntry = {
    ...structuredClone(entry),
    id: nextId('entry'),
    number: nextEntryNumber(entries),
    date: todayIso(),
    type: 'reversal',
    status: 'draft',
    reversalOf: entry.id,
    correctedFrom: undefined,
    audit: [],
    lines: filledLines(entry.lines).map((l) => ({
      ...l,
      id: nextId('line'),
      debit: l.credit,
      credit: l.debit,
    })),
  }
  return padEntryLines(withAudit(reversed, 'reversed'))
}

// القيد التصحيحي: نسخة تسوية من المرحّل تُعدَّل ثم تُرحَّل، دون لمس الأصل
export function correctiveEntry(entry: JournalEntry, entries: JournalEntry[]): JournalEntry {
  const corrective: JournalEntry = {
    ...structuredClone(entry),
    id: nextId('entry'),
    number: nextEntryNumber(entries),
    date: todayIso(),
    type: 'adjustment',
    status: 'draft',
    correctedFrom: entry.id,
    reversalOf: undefined,
    audit: [],
    lines: filledLines(entry.lines).map((l) => ({ ...l, id: nextId('line') })),
  }
  return padEntryLines(withAudit(corrective, 'corrected'))
}

export interface EntrySearchContext {
  fileTitle: (file: JournalFile) => string
  accountLabel: (accountId: string) => string
  text: (value: string) => string
}

// بحث برقم القيد أو الجهة أو الحساب أو المرجع أو البيان
export function searchEntries(
  entries: JournalEntry[],
  files: JournalFile[],
  query: string,
  ctx: EntrySearchContext,
): JournalEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return entries
  return entries.filter((entry) => {
    const file = files.find((f) => f.id === entry.fileId)
    const haystack = [
      entry.number,
      entry.reference,
      ctx.text(entry.description),
      file ? ctx.fileTitle(file) : '',
      file?.code ?? '',
      file?.accountId ? ctx.accountLabel(file.accountId) : '',
      ...entry.lines.flatMap((l) => [
        l.accountId ? ctx.accountLabel(l.accountId) : '',
        l.reference,
        l.invoiceNo,
        ctx.text(l.description),
      ]),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

export function fileEntries(entries: JournalEntry[], fileId: string): JournalEntry[] {
  return entries.filter((e) => e.fileId === fileId)
}

// حركات الملف موحدة مهما كان مصدرها: قيود يومية مشتقة بسطر سطر،
// وحركات خارجية كالفواتير والسندات عند ربط شاشاتها لاحقًا
export function fileMovements(
  entries: JournalEntry[],
  movements: FileMovement[],
  fileId: string,
): LedgerMovement[] {
  const fromEntries: LedgerMovement[] = fileEntries(entries, fileId).flatMap(
    (entry) =>
      filledLines(entry.lines).map((line) => ({
        id: `${entry.id}:${line.id}`,
        fileId,
        sourceType: 'journal' as const,
        sourceNumber: entry.number,
        date: entry.date,
        description: line.description || entry.description,
        reference: line.reference || entry.reference,
        accountId: line.accountId,
        debit: line.debit,
        credit: line.credit,
        status: entry.status,
        entry,
      })),
  )
  const external: LedgerMovement[] = movements
    .filter((m) => m.fileId === fileId)
    .map((m) => ({ ...m }))
  return [...fromEntries, ...external].sort((a, b) => a.date.localeCompare(b.date))
}

export function fileTotals(
  entries: JournalEntry[],
  fileId: string,
  movements: FileMovement[] = [],
): EntryTotals {
  const lines = fileMovements(entries, movements, fileId)
    .filter((m) => m.status !== 'cancelled')
    .map((m) => ({ debit: m.debit, credit: m.credit }) as JournalLine)
  return entryTotals({ lines })
}

// فترة الملف: من قبل إلى أو تساويه
export function validFilePeriod(from?: string, to?: string): boolean {
  return Boolean(from && to && from <= to)
}

// حركة خارج فترة ملفها تنبيه واجهاتي فقط، لا منع قاسٍ من الحفظ
export function movementOutsidePeriod(file: JournalFile, date: string): boolean {
  if (!file.periodFrom || !file.periodTo || !date) return false
  return date < file.periodFrom || date > file.periodTo
}

// بحث الملفات برقم الملف أو اسمه أو حسابه المرتبط أو جهته
export function searchFiles(
  files: JournalFile[],
  query: string,
  ctx: EntrySearchContext & { partyLabel: (file: JournalFile) => string },
): JournalFile[] {
  const q = query.trim().toLowerCase()
  if (!q) return files
  return files.filter((file) =>
    [
      file.code,
      ctx.fileTitle(file),
      file.accountId ? ctx.accountLabel(file.accountId) : '',
      ctx.partyLabel(file),
    ]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
}

// تصدير CSV من المتصفح مباشرة حتى ربط الخادم
export function entriesToCsv(
  entries: JournalEntry[],
  label: (entry: JournalEntry) => Record<string, string>,
): string {
  const rows = entries.map(label)
  const headers = rows.length ? Object.keys(rows[0]) : []
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h] ?? '')).join(',')),
  ].join('\n')
}
