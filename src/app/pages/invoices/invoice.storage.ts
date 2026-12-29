// حفظ محلي تجريبي واجهاتي للفواتير المدخلة حتى تبقى بعد الإغلاق والرجوع
// ليس قاعدة بيانات؛ يُستبدل بالباك إند عند ربطه.
import { initialInvoices } from './invoice.mock'
import type { Invoice } from './invoice.types'

const STORAGE_KEY = 'tm-tech-invoices-demo-v1'

export function defaultInvoices(): Invoice[] {
  return structuredClone(initialInvoices)
}

export function loadInvoices(): Invoice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultInvoices()
    const parsed = JSON.parse(raw) as Invoice[]
    if (!Array.isArray(parsed)) return defaultInvoices()
    return parsed
  } catch {
    return defaultInvoices()
  }
}

export function saveInvoices(invoices: Invoice[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices))
  } catch {
    // التخزين غير متاح: الفواتير تعمل في الجلسة فقط
  }
}
