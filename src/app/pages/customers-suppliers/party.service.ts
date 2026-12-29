// منطق شاشة العملاء والموردين منفصلًا عن العرض:
// ترقيم تلقائي وتحقق وبحث وكشف حساب مبسط، جاهز للربط بالباك إند.
import type { Invoice } from '../invoices/invoice.types'
import { invoiceTotals } from '../invoices/invoice.service'
import type { Party, PartyKind, PartyStatementLine } from './party.types'

// الرقم التالي لكل نوع: CUS للعميل وSUP للمورد، بعد أعلى رقم موجود
// ملاحظة مستقبلية: أرقام شجرة الحسابات وأب العملاء والموردين وأبنائهم
// تُفصَّل لاحقًا في الدليل المحاسبي المتكامل، فيُستبدل هذا التوليد به
export function nextPartyCode(parties: Party[], kind: PartyKind): string {
  const prefix = kind === 'customer' ? 'CUS' : 'SUP'
  const max = parties
    .filter((p) => p.kind === kind)
    .reduce((acc, p) => {
      const match = p.code.match(/(\d+)$/)
      return match ? Math.max(acc, Number(match[1])) : acc
    }, 0)
  return `${prefix}-${String(max + 1).padStart(3, '0')}`
}

export function newParty(parties: Party[], kind: PartyKind): Party {
  return {
    id: `party-${kind}-${Date.now()}`,
    code: nextPartyCode(parties, kind),
    kind,
    name: '',
    currency: 'SAR',
    mobile: '',
    whatsapp: '',
    city: '',
    taxNumber: '',
    commercialRegister: '',
    email: '',
    address: '',
    contactPerson: '',
    creditLimit: 0,
    paymentTermsDays: 30,
    openingDebit: 0,
    openingCredit: 0,
    status: 'active',
    notes: '',
  }
}

export type PartyValidationError =
  | 'parties.errors.nameRequired'
  | 'parties.errors.mobileInvalid'
  | 'parties.errors.whatsappInvalid'
  | 'parties.errors.taxInvalid'
  | 'parties.errors.emailInvalid'
  | 'parties.errors.duplicateName'
  | 'parties.errors.duplicateMobile'
  | 'parties.errors.duplicateCode'

// صيغة جوال معقولة: أرقام و+ ومسافات، من 7 إلى 15 رقمًا
function phoneOk(value: string): boolean {
  if (!value.trim()) return true
  const digits = value.replace(/[^\d]/g, '')
  return /^\+?[\d\s-]+$/.test(value.trim()) && digits.length >= 7 && digits.length <= 15
}

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')

export function validateParty(
  party: Party,
  all: Party[],
  nameLabel: (party: Party) => string,
): PartyValidationError[] {
  const errors = new Set<PartyValidationError>()
  if (!party.name.trim()) errors.add('parties.errors.nameRequired')
  if (!phoneOk(party.mobile)) errors.add('parties.errors.mobileInvalid')
  if (!phoneOk(party.whatsapp)) errors.add('parties.errors.whatsappInvalid')
  // الرقم الضريبي إن أُدخل: 15 رقمًا كما هو متعارف محليًا، دون افتراض قاعدة رسمية
  if (party.taxNumber.trim() && !/^\d{15}$/.test(party.taxNumber.trim())) {
    errors.add('parties.errors.taxInvalid')
  }
  if (party.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(party.email.trim())) {
    errors.add('parties.errors.emailInvalid')
  }
  const others = all.filter((p) => p.id !== party.id)
  const sameKind = others.filter((p) => p.kind === party.kind)
  if (
    party.name.trim() &&
    sameKind.some((p) => normalize(nameLabel(p)) === normalize(party.name))
  ) {
    errors.add('parties.errors.duplicateName')
  }
  const mobileDigits = party.mobile.replace(/[^\d]/g, '')
  if (
    mobileDigits &&
    sameKind.some((p) => p.mobile.replace(/[^\d]/g, '') === mobileDigits)
  ) {
    errors.add('parties.errors.duplicateMobile')
  }
  if (others.some((p) => normalize(p.code) === normalize(party.code))) {
    errors.add('parties.errors.duplicateCode')
  }
  return [...errors]
}

// بحث بالرقم والاسم والجوال والواتساب والتصنيف والمدينة، متسامح مع الهمزات
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()
}

export function searchParties(
  parties: Party[],
  query: string,
  labels: {
    name: (party: Party) => string
    category: (party: Party) => string
    city: (party: Party) => string
  },
): Party[] {
  const q = normalizeSearch(query)
  if (!q) return parties
  return parties.filter((party) =>
    [party.code, labels.name(party), party.mobile, party.whatsapp, labels.category(party), labels.city(party)]
      .some((field) => normalizeSearch(field).includes(q)),
  )
}

// رصيد تجريبي: افتتاحي زائد باقي فواتيره غير الملغاة
// العميل مدين بباقي مبيعاته والمورد دائن بباقي مشترياته
export function partyBalance(party: Party, invoices: Invoice[]): number {
  const opening = party.openingDebit - party.openingCredit
  const invoicesBalance = invoices
    .filter((i) => i.partyId === party.id && i.status !== 'cancelled')
    .reduce((sum, i) => sum + invoiceTotals(i).remaining, 0)
  return party.kind === 'customer'
    ? opening + invoicesBalance
    : opening - invoicesBalance
}

export function partyHasMovements(party: Party, invoices: Invoice[]): boolean {
  return invoices.some((i) => i.partyId === party.id && i.status !== 'cancelled')
}

// كشف حساب مبسط: رصيد افتتاحي ثم فواتيره بمدين ودائن ورصيد جارٍ
export function partyStatement(
  party: Party,
  invoices: Invoice[],
  labels: { opening: string; invoice: (invoice: Invoice) => string },
): PartyStatementLine[] {
  const lines: PartyStatementLine[] = []
  let balance = party.openingDebit - party.openingCredit
  if (party.openingDebit || party.openingCredit) {
    lines.push({
      id: 'opening',
      date: '',
      description: labels.opening,
      reference: '',
      debit: party.openingDebit,
      credit: party.openingCredit,
      balance,
    })
  }
  const own = invoices
    .filter((i) => i.partyId === party.id && i.status !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date))
  for (const invoice of own) {
    const totals = invoiceTotals(invoice)
    // الفاتورة مدين على العميل ودائن للمورد، والمدفوع عكسها
    const debit = party.kind === 'customer' ? totals.net : totals.paid
    const credit = party.kind === 'customer' ? totals.paid : totals.net
    balance += debit - credit
    lines.push({
      id: invoice.id,
      date: invoice.date,
      description: labels.invoice(invoice),
      reference: invoice.reference || invoice.number,
      debit,
      credit,
      balance,
    })
  }
  return lines
}
