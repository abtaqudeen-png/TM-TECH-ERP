// حفظ محلي تجريبي واجهاتي فقط لبيانات القيود والملفات المدخلة،
// حتى تبقى ظاهرة بعد إغلاق التطبيق والرجوع في مرحلة الواجهات.
// هذا ليس قاعدة بيانات محاسبية، وسيُستبدل بالباك إند عند ربطه،
// وزر إعادة تعيين البيانات التجريبية يرجع بالبيانات الافتراضية.
import { initialEntries, initialFiles, initialMovements } from './journal.mock'
import type { FileMovement, JournalEntry, JournalFile } from './journal.types'

export interface JournalDemoData {
  files: JournalFile[]
  entries: JournalEntry[]
  movements: FileMovement[]
}

const STORAGE_KEY = 'tm-tech-journal-demo-v1'

// حدث داخل التطبيق يعلن تغير بيانات القيود والملفات،
// حتى تلتقطه الشاشات المفتوحة في تبويبات أخرى كالفواتير
export const JOURNAL_DATA_EVENT = 'tm-tech-journal-data'

export function defaultJournalData(): JournalDemoData {
  return structuredClone({
    files: initialFiles,
    entries: initialEntries,
    movements: initialMovements,
  })
}

export function loadJournalData(): JournalDemoData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultJournalData()
    const parsed = JSON.parse(raw) as Partial<JournalDemoData>
    if (
      !Array.isArray(parsed.files) ||
      !Array.isArray(parsed.entries) ||
      parsed.files.length === 0
    ) {
      return defaultJournalData()
    }
    return {
      files: parsed.files,
      entries: parsed.entries,
      movements: Array.isArray(parsed.movements)
        ? parsed.movements
        : structuredClone(initialMovements),
    }
  } catch {
    return defaultJournalData()
  }
}

export function saveJournalData(data: JournalDemoData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    window.dispatchEvent(new CustomEvent(JOURNAL_DATA_EVENT))
  } catch {
    // التخزين غير متاح: البيانات تعمل في الجلسة فقط
  }
}

export function resetJournalData(): JournalDemoData {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // تجاهل: إعادة التعيين في الحالة تكفي
  }
  return defaultJournalData()
}
