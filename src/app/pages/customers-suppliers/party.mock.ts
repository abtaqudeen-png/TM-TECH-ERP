// بيانات وهمية واقعية للعملاء والموردين وتصنيفاتهم وعملاتهم
// معرفات الأربعة الأوائل هي نفسها المستعملة في القيود والفواتير،
// حتى تظهر أسماؤهم وحركاتهم متسقة بين الشاشات.
import type { Party, PartyCategory } from './party.types'

// عملات وهمية للاختيار فقط؛ إعدادات العملات وأسعار الصرف بينها
// شاشة لاحقة مستقلة كما قرر المستخدم، فلا سعر صرف هنا
export const partyCurrencies = ['SAR', 'USD', 'EUR', 'AED', 'YER']

// تصنيفات بأصناف مدينة وجهة وفئة لفرز تقارير العملاء والموردين لاحقًا
export const initialCategories: PartyCategory[] = [
  { id: 'cat-dammam', name: 'parties.categories.dammam', kind: 'both' },
  { id: 'cat-riyadh', name: 'parties.categories.riyadh', kind: 'both' },
  { id: 'cat-jeddah', name: 'parties.categories.jeddah', kind: 'both' },
  { id: 'cat-wholesale', name: 'parties.categories.wholesale', kind: 'customer' },
  { id: 'cat-retail', name: 'parties.categories.retail', kind: 'customer' },
  { id: 'cat-food-suppliers', name: 'parties.categories.foodSuppliers', kind: 'supplier' },
  { id: 'cat-services', name: 'parties.categories.services', kind: 'both' },
]

function party(partial: Partial<Party> & Pick<Party, 'id' | 'code' | 'kind' | 'name'>): Party {
  return {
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
    ...partial,
  }
}

export const initialParties: Party[] = [
  party({
    id: 'cust-noor', code: 'CUS-001', kind: 'customer', name: 'journal.parties.custNoor',
    categoryId: 'cat-dammam', mobile: '0501234567', whatsapp: '0501234567',
    city: 'parties.cities.dammam', taxNumber: '300123456700003',
    commercialRegister: '2050123456', email: 'info@noor.example',
    contactPerson: 'parties.mock.contactNoor', creditLimit: 50000,
    accountId: 'receivables', fileId: 'file-noor',
  }),
  party({
    id: 'cust-safa', code: 'CUS-002', kind: 'customer', name: 'journal.parties.custSafa',
    categoryId: 'cat-retail', mobile: '0559876543', whatsapp: '0559876543',
    city: 'parties.cities.khobar', creditLimit: 20000, accountId: 'receivables',
  }),
  party({
    id: 'cust-waha', code: 'CUS-003', kind: 'customer', name: 'parties.mock.custWaha',
    categoryId: 'cat-riyadh', mobile: '0534567890', whatsapp: '',
    city: 'parties.cities.riyadh', openingDebit: 3200, status: 'suspended',
    accountId: 'receivables',
  }),
  party({
    id: 'supp-atlas', code: 'SUP-001', kind: 'supplier', name: 'journal.parties.suppAtlas',
    categoryId: 'cat-food-suppliers', mobile: '0507654321', whatsapp: '0507654321',
    city: 'parties.cities.dammam', taxNumber: '300765432100003',
    commercialRegister: '2050765432', creditLimit: 80000,
    accountId: 'payables', fileId: 'file-atlas',
  }),
  party({
    id: 'supp-delta', code: 'SUP-002', kind: 'supplier', name: 'journal.parties.suppDelta',
    categoryId: 'cat-jeddah', mobile: '0561239874', whatsapp: '',
    city: 'parties.cities.jeddah', accountId: 'payables',
  }),
  party({
    id: 'supp-najd', code: 'SUP-003', kind: 'supplier', name: 'parties.mock.suppNajd',
    categoryId: 'cat-services', mobile: '0543210987', whatsapp: '0543210987',
    city: 'parties.cities.riyadh', openingCredit: 1500, accountId: 'payables',
  }),
]
