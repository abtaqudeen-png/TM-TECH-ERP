// جسر الفواتير وملفات القيود المستمرة:
// اختيار ملف في رأس الفاتورة أو في سطر من أسطرها يجعل حركة السطر
// تظهر داخل ذلك الملف في شاشة القيود اليومية له وعليه، بنموذج
// حركات الملف الموحد والحفظ المحلي التجريبي نفسه.
// إن اختلف ملف السطر عن ملف الرأس فملف السطر هو المعتمد لحركته.
import {
  loadJournalData,
  saveJournalData,
} from '../journal-entries/journal.storage'
import type { FileMovement } from '../journal-entries/journal.types'
import {
  effectiveLineFileId,
  filledInvoiceLines,
  invoiceLineAmounts,
  itemById,
} from './invoice.service'
import type { Invoice } from './invoice.types'

// حركات مولدة من الفواتير تُعرف بهذه البادئة فتُستبدل عند كل حفظ
// دون مساس بالحركات اليدوية أو الوهمية الأخرى في الملفات
const GENERATED_PREFIX = 'invoice-movement:'

export function invoiceMovements(invoice: Invoice): FileMovement[] {
  return filledInvoiceLines(invoice.lines)
    .map((line) => {
      const fileId = effectiveLineFileId(invoice, line)
      if (!fileId) return undefined
      const item = itemById(line.itemId)
      const total = invoiceLineAmounts(line).total
      const movement: FileMovement = {
        id: `${GENERATED_PREFIX}${invoice.id}:${line.id}`,
        fileId,
        sourceType: invoice.kind === 'sales' ? 'salesInvoice' : 'purchaseInvoice',
        sourceNumber: invoice.number,
        date: invoice.date,
        // وصف الحركة مفتاح ترجمة الصنف إن عُرف، وإلا بيان الفاتورة
        description: item ? item.nameKey : invoice.description,
        reference: invoice.reference || invoice.number,
        accountId: line.accountId,
        // المبيعات له مدينًا والمشتريات عليه دائنًا بقيمة السطر شاملة الضريبة
        debit: invoice.kind === 'sales' ? total : 0,
        credit: invoice.kind === 'purchase' ? total : 0,
        status: invoice.status,
      }
      return movement
    })
    .filter((movement): movement is FileMovement => movement !== undefined)
}

// مزامنة حركات كل الفواتير إلى حفظ القيود: حذف المولدة القديمة وإضافة الحالية
export function syncInvoiceMovements(invoices: Invoice[]): void {
  const journal = loadJournalData()
  const kept = journal.movements.filter(
    (movement) => !movement.id.startsWith(GENERATED_PREFIX),
  )
  const generated = invoices.flatMap(invoiceMovements)
  saveJournalData({ ...journal, movements: [...kept, ...generated] })
}
