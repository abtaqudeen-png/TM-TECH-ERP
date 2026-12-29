// مساعدات عرض مشتركة لشاشة القيود اليومية
import { chartAccounts } from './journal.mock'
import type { JournalFile } from './journal.types'

export function displayText(t: (key: string) => string, value: string): string {
  // نصوص البيانات الوهمية مفاتيح ترجمة، ونصوص المستخدم تظهر كما كتبها
  return value.startsWith('journal.') ||
    value.startsWith('invoices.') ||
    value.startsWith('parties.')
    ? t(value)
    : value
}

export function accountLabel(t: (key: string) => string, accountId: string): string {
  const account = chartAccounts.find((a) => a.id === accountId)
  return account ? `${account.code} — ${t(account.nameKey)}` : accountId
}

export function fileTitle(t: (key: string) => string, file: JournalFile): string {
  return file.titleKey ? t(file.titleKey) : (file.title ?? file.code)
}
