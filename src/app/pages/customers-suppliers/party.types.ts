// أنواع شاشة العملاء والموردين
// عقد واجهة حتى ربط الباك إند؛ البيانات وهمية وحفظها تجريبي محلي.
export type PartyKind = 'customer' | 'supplier'
export type PartyStatus = 'active' | 'suspended'

export interface PartyCategory {
  id: string
  // اسم التصنيف: مفتاح ترجمة للوهمي، ونص حر لما يضيفه المستخدم
  name: string
  kind: PartyKind | 'both'
}

export interface Party {
  id: string
  // رقم تلقائي CUS-001 للعميل وSUP-001 للمورد؛ ترقيم شجرة الحسابات
  // وأب العملاء والموردين وأبنائهم يُفصَّل لاحقًا في الدليل المحاسبي المتكامل
  code: string
  kind: PartyKind
  // الاسم: مفتاح ترجمة للبيانات الوهمية، ونص حر لما يدخله المستخدم
  name: string
  categoryId?: string
  // العملة من قائمة وهمية؛ إعدادات العملات وأسعار الصرف شاشة لاحقة
  currency: string
  mobile: string
  whatsapp: string
  city: string
  taxNumber: string
  commercialRegister: string
  email: string
  address: string
  contactPerson: string
  creditLimit: number
  paymentTermsDays: number
  openingDebit: number
  openingCredit: number
  // حساب مرتبط اختياري من دليل الحسابات الحالي
  accountId?: string
  // ملف قيد مستمر اختياري
  fileId?: string
  status: PartyStatus
  notes: string
}

export interface PartyStatementLine {
  id: string
  date: string
  description: string
  reference: string
  debit: number
  credit: number
  balance: number
}
