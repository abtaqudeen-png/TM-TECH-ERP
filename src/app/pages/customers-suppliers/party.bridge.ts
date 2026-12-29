// جسر العملاء والموردين وشاشتي الفواتير:
// من يُضاف في صفحة العملاء والموردين يظهر في قوائم فواتير المبيعات
// والمشتريات من الحفظ المحلي التجريبي نفسه، والموقوف لا يُختار لفواتير جديدة.
import { journalParties } from '../journal-entries/journal.mock'
import { loadPartiesData } from './party.storage'
import type { Party, PartyKind } from './party.types'

export function partyDisplayName(
  t: (key: string) => string,
  party: Party,
): string {
  // أسماء البيانات الوهمية مفاتيح ترجمة، وأسماء المستخدم كما كتبها
  return party.name.startsWith('journal.') || party.name.startsWith('parties.')
    ? t(party.name)
    : party.name
}

export function invoicePartyOptions(
  t: (key: string) => string,
  kind: PartyKind,
): { value: string; label: string }[] {
  return loadPartiesData()
    .parties.filter((p) => p.kind === kind && p.status === 'active')
    .map((p) => ({ value: p.id, label: `${p.code} — ${partyDisplayName(t, p)}` }))
}

// اسم أي طرف في الفواتير: عميل أو مورد من صفحتهما، ومندوب من بيانات القيود
export function invoicePartyLabel(
  t: (key: string) => string,
  partyId: string,
): string {
  const party = loadPartiesData().parties.find((p) => p.id === partyId)
  if (party) return partyDisplayName(t, party)
  const journalParty = journalParties.find((p) => p.id === partyId)
  return journalParty ? t(journalParty.nameKey) : partyId
}
