// حفظ محلي تجريبي واجهاتي للعملاء والموردين وتصنيفاتهم المدخلة،
// حتى تبقى بعد إغلاق التطبيق والرجوع في مرحلة الواجهات.
// ليس قاعدة بيانات؛ يُستبدل بالباك إند عند ربطه،
// وزر إعادة تعيين البيانات التجريبية يرجع بالبيانات الافتراضية.
import { initialCategories, initialParties } from './party.mock'
import type { Party, PartyCategory } from './party.types'

export interface PartiesDemoData {
  parties: Party[]
  categories: PartyCategory[]
}

const STORAGE_KEY = 'tm-tech-parties-demo-v1'

// حدث داخل التطبيق يعلن تغير العملاء والموردين،
// حتى تلتقطه شاشتا الفواتير المفتوحتان في تبويبين آخرين
export const PARTIES_DATA_EVENT = 'tm-tech-parties-data'

export function defaultPartiesData(): PartiesDemoData {
  return structuredClone({ parties: initialParties, categories: initialCategories })
}

export function loadPartiesData(): PartiesDemoData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultPartiesData()
    const parsed = JSON.parse(raw) as Partial<PartiesDemoData>
    if (!Array.isArray(parsed.parties) || parsed.parties.length === 0) {
      return defaultPartiesData()
    }
    return {
      parties: parsed.parties,
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
        : structuredClone(initialCategories),
    }
  } catch {
    return defaultPartiesData()
  }
}

export function savePartiesData(data: PartiesDemoData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    window.dispatchEvent(new CustomEvent(PARTIES_DATA_EVENT))
  } catch {
    // التخزين غير متاح: البيانات تعمل في الجلسة فقط
  }
}

export function resetPartiesData(): PartiesDemoData {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // تجاهل: إعادة التعيين في الحالة تكفي
  }
  return defaultPartiesData()
}
