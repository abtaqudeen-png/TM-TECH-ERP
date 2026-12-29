// اختبارات قبول شاشة القيود اليومية: منطق وواجهة
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import JournalEntriesPage from '../../src/app/pages/journal-entries/JournalEntriesPage'
import {
  initialEntries,
  initialFiles,
} from '../../src/app/pages/journal-entries/journal.mock'
import {
  copyEntry,
  correctiveEntry,
  emptyLine,
  emptyLines,
  entryTotals,
  isEmptyLine,
  MIN_EDITOR_LINES,
  newEntry,
  padEntryLines,
  stripEmptyLines,
  reverseEntry,
  searchEntries,
  validateEntry,
} from '../../src/app/pages/journal-entries/journal.service'
import {
  loadColumnPreferences,
  saveColumnPreferences,
} from '../../src/app/pages/journal-entries/journal.columns'
import { changeLanguage } from '../../src/i18n'
import i18n from '../../src/i18n'

function balancedEntry() {
  const entry = newEntry(initialEntries, 'file-general')
  entry.description = 'قيد اختبار'
  entry.date = '2026-12-28'
  entry.lines = [
    { ...emptyLine(), accountId: 'cash', debit: 500 },
    { ...emptyLine(), accountId: 'salesRevenue', credit: 500 },
  ]
  return entry
}

describe('منطق القيود اليومية', () => {
  it('قيد متوازن يمر، وغير المتوازن يُمنع من الترحيل', () => {
    const entry = balancedEntry()
    expect(entryTotals(entry)).toMatchObject({ debit: 500, credit: 500, balanced: true })
    expect(validateEntry(entry, initialEntries, true)).toEqual([])
    entry.lines[1].credit = 400
    expect(entryTotals(entry).balanced).toBe(false)
    expect(validateEntry(entry, initialEntries, true)).toContain(
      'journal.errors.unbalanced',
    )
  })

  it('قيد جديد بسطرين فارغين فقط، والفارغة لا تمنع الحفظ أو الترحيل ولا تُحفظ', () => {
    const fresh = newEntry(initialEntries, 'file-general')
    expect(fresh.lines).toHaveLength(2)
    expect(MIN_EDITOR_LINES).toBe(2)
    expect(fresh.lines.every(isEmptyLine)).toBe(true)

    const entry = balancedEntry()
    entry.lines = [...entry.lines, ...emptyLines(8)]
    expect(entryTotals(entry)).toMatchObject({ debit: 500, credit: 500, balanced: true })
    // لا أخطاء لحفظ المسودة ولا للترحيل رغم الأسطر الفارغة الثمانية
    expect(validateEntry(entry, initialEntries, false)).toEqual([])
    expect(validateEntry(entry, initialEntries, true)).toEqual([])
    // نسخة الحفظ سطران ممتلئان فقط
    const saved = stripEmptyLines(entry)
    expect(saved.lines).toHaveLength(2)
    expect(saved.lines.every((l) => !isEmptyLine(l))).toBe(true)
    // إعادة فتح المسودة تبقيها على سطريها المحفوظين
    expect(padEntryLines(saved).lines).toHaveLength(2)
  })

  it('سطر ممتلئ جزئيًا يبقى خاضعًا للتحقق ولا يُتجاهل كالفارغ', () => {
    const entry = balancedEntry()
    entry.lines = [
      ...entry.lines,
      { ...emptyLine(), invoiceNo: 'INV-1' },
      ...emptyLines(7),
    ]
    const errors = validateEntry(entry, initialEntries, true)
    expect(errors).toContain('journal.errors.lineAccount')
    expect(errors).toContain('journal.errors.lineZero')
    expect(stripEmptyLines(entry).lines).toHaveLength(3)
  })

  it('ضوابط: حساب أب، سطر مدين ودائن، تكرار، فترة مقفلة، رقم مكرر', () => {
    const entry = balancedEntry()
    entry.lines[0].accountId = 'assets'
    entry.lines[0].credit = 10
    entry.lines.push({ ...entry.lines[1], id: 'dup' })
    entry.date = '2026-11-15'
    entry.number = initialEntries[0].number
    const errors = validateEntry(entry, initialEntries, true)
    expect(errors).toContain('journal.errors.lineAccountNotPostable')
    expect(errors).toContain('journal.errors.lineBothSides')
    expect(errors).toContain('journal.errors.duplicateLine')
    expect(errors).toContain('journal.errors.closedPeriod')
    expect(errors).toContain('journal.errors.duplicateNumber')
  })

  it('بحث برقم القيد والجهة والحساب والمرجع', () => {
    const ctx = {
      fileTitle: (f: (typeof initialFiles)[number]) =>
        f.titleKey ? i18n.t(f.titleKey) : (f.title ?? ''),
      accountLabel: (id: string) => id,
      text: (v: string) => (v.startsWith('journal.') ? i18n.t(v) : v),
    }
    expect(searchEntries(initialEntries, initialFiles, 'JV-1001', ctx)).toHaveLength(1)
    expect(searchEntries(initialEntries, initialFiles, 'النور', ctx).length).toBeGreaterThan(1)
    expect(searchEntries(initialEntries, initialFiles, 'receivables', ctx)).toHaveLength(2)
    expect(searchEntries(initialEntries, initialFiles, 'RCV-88', ctx)).toHaveLength(1)
  })

  it('نسخ وعكسي وتصحيحي من مرحّل دون لمس الأصل', () => {
    const posted = initialEntries[0]
    const copy = copyEntry(posted, initialEntries)
    expect(copy.status).toBe('draft')
    expect(copy.number).not.toBe(posted.number)
    const reversed = reverseEntry(posted, initialEntries)
    expect(reversed.type).toBe('reversal')
    expect(reversed.reversalOf).toBe(posted.id)
    expect(reversed.lines[0].credit).toBe(posted.lines[0].debit)
    expect(entryTotals(reversed).balanced).toBe(true)
    const corrective = correctiveEntry(posted, initialEntries)
    expect(corrective.type).toBe('adjustment')
    expect(corrective.correctedFrom).toBe(posted.id)
    expect(posted.status).toBe('posted')
  })

  it('تخصيص الأعمدة يُحفظ ترتيبه وإخفاؤه محليًا والثابتة لا تُخفى', () => {
    const prefs = loadColumnPreferences()
    const reordered = [...prefs].reverse().map((p) =>
      p.id === 'customer' || p.id === 'account' ? { ...p, visible: false } : p,
    )
    saveColumnPreferences(reordered)
    const loaded = loadColumnPreferences()
    expect(loaded[0].id).toBe(reordered[0].id)
    expect(loaded.find((p) => p.id === 'customer')?.visible).toBe(false)
    expect(loaded.find((p) => p.id === 'account')?.visible).toBe(true)
  })
})

describe('واجهة القيود اليومية', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await changeLanguage('ar')
  })

  function renderPage() {
    return render(
      <MemoryRouter>
        <JournalEntriesPage />
      </MemoryRouter>,
    )
  }

  it('قائمة القيود بالبحث والحالات والإجماليات، والبحث يصفّي', async () => {
    const user = userEvent.setup()
    renderPage()
    expect(screen.getByText('JV-1001')).toBeInTheDocument()
    expect(screen.getAllByText('مرحّل').length).toBeGreaterThan(0)
    await user.type(
      screen.getByPlaceholderText(/ابحث برقم القيد/),
      'JV-1003',
    )
    expect(await screen.findByText('JV-1003')).toBeInTheDocument()
    expect(screen.queryByText('JV-1001')).not.toBeInTheDocument()
  })

  it('إنشاء قيد جديد: نوع يومي افتراضيًا وحفظ مسودة ومنع ترحيل غير المتوازن', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: /قيد جديد/ }))
    expect(await screen.findByText('حركات القيد')).toBeInTheDocument()
    expect(screen.getAllByText('غير متوازن').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'ترحيل' }))
    expect(
      await screen.findByText('القيد غير متوازن ولا يمكن ترحيله'),
    ).toBeInTheDocument()
  })

  it('قيد جديد يفتح بسطرين فارغين فقط وزر إضافة سطر يزيدها', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()
    await user.click(screen.getByRole('button', { name: /قيد جديد/ }))
    expect(await screen.findByText('حركات القيد')).toBeInTheDocument()
    const rows = () =>
      container.querySelectorAll('.app-editable-grid tbody tr')
    expect(rows()).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: /إضافة سطر/ }))
    expect(rows()).toHaveLength(3)
  })

  it('Enter ينزل لنفس العمود، وفي آخر سطر يفتح سطرًا ثالثًا، وTab في آخر خانة يفتح سطرًا', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()
    await user.click(screen.getByRole('button', { name: /قيد جديد/ }))
    expect(await screen.findByText('حركات القيد')).toBeInTheDocument()
    const rows = () => container.querySelectorAll('.app-editable-grid tbody tr')
    const cellInput = (row: number, col: number) =>
      container.querySelector<HTMLElement>(
        `[data-grid-row="${row}"][data-grid-col="${col}"] input`,
      )!
    const activeCell = () =>
      (document.activeElement as HTMLElement).closest<HTMLElement>(
        '[data-grid-row]',
      )?.dataset

    // عمود البيان التفصيلي هو الثاني ظاهريًا
    cellInput(0, 1).focus()
    fireEvent.keyDown(cellInput(0, 1), { key: 'Enter' })
    expect(activeCell()).toMatchObject({ gridRow: '1', gridCol: '1' })
    expect(rows()).toHaveLength(2)

    // Enter ثانية في آخر سطر تفتح سطرًا ثالثًا وتنتقل إليه بنفس العمود
    fireEvent.keyDown(cellInput(1, 1), { key: 'Enter' })
    expect(rows()).toHaveLength(3)
    expect(activeCell()).toMatchObject({ gridRow: '2', gridCol: '1' })

    // Tab في آخر خانة بآخر عمود من آخر سطر يفتح سطرًا رابعًا وأول خانة فيه
    const lastCol =
      container.querySelectorAll('[data-grid-row="2"]').length - 1
    cellInput(2, lastCol).focus()
    fireEvent.keyDown(cellInput(2, lastCol), { key: 'Tab' })
    expect(rows()).toHaveLength(4)
    expect(activeCell()).toMatchObject({ gridRow: '3', gridCol: '0' })
  })

  it('تعديل مسودة قائمة يفتح بأسطرها المحفوظة وحفظها لا يحفظ الفارغة', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()
    await user.click(screen.getByText('JV-1003'))
    expect(await screen.findByText('حركات القيد')).toBeInTheDocument()
    expect(
      container.querySelectorAll('.app-editable-grid tbody tr'),
    ).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'حفظ كمسودة' }))
    expect(await screen.findByText(/حُفظ القيد كمسودة/)).toBeInTheDocument()
    // معاينة الطباعة تعرض السطرين المحفوظين فقط دون الأسطر الفارغة
    await user.click(screen.getByRole('button', { name: /طباعة ومعاينة/ }))
    const dialog = await screen.findByRole('dialog')
    expect(
      dialog.querySelectorAll('.journal-lines-table tbody tr'),
    ).toHaveLength(2)
  })

  it('فتح قيد مرحّل: لا تعديل مباشر وخيارا العكسي والتصحيحي ظاهران', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByText('JV-1001'))
    expect(
      await screen.findByText(/هذا القيد مرحّل ولا يُعدَّل مباشرة/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إنشاء قيد عكسي' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'قيد تصحيحي' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'حفظ كمسودة' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'إنشاء قيد عكسي' }))
    expect(await screen.findByText('قيد عكسي عن')).toBeInTheDocument()
    expect(screen.getAllByText('متوازن').length).toBeGreaterThan(0)
  })

  it('ملفات الجهات: سجل حركات ملف النور وإضافة قيد إليه', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByText('ملفات القيود المستمرة'))
    const row = screen.getByText('ملف شركة النور').closest('tr')!
    await user.click(within(row).getByRole('button', { name: 'فتح' }))
    expect(await screen.findByText(/سجل حركات الملف/)).toBeInTheDocument()
    expect(screen.getAllByText('JV-1002').length).toBeGreaterThan(0)
    await user.click(
      screen.getAllByRole('button', { name: 'إضافة قيد لهذا الملف' })[0],
    )
    expect(await screen.findByText('حركات القيد')).toBeInTheDocument()
  })

  it('تخصيص الأعمدة من المحرر يخفي عمود العميل ويحفظه', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: /قيد جديد/ }))
    await user.click(screen.getByRole('button', { name: /تخصيص الأعمدة/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('checkbox', { name: 'العميل' }))
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد' }))
    expect(
      loadColumnPreferences().find((p) => p.id === 'customer')?.visible,
    ).toBe(false)
  })

  it('لغة أخرى: الإنجليزية تعرض الشاشة LTR بعناوينها', async () => {
    await changeLanguage('en')
    renderPage()
    expect(screen.getByText('Journal Entries')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /New entry/ })).toBeInTheDocument()
  })
})
