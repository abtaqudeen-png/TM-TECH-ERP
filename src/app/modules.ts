// سجل وحدات النظام المركزي
// إضافة وحدة جديدة مستقبلًا تكون بإضافة عنصر هنا فقط،
// دون إعادة بناء الشاشة الرئيسية أو تكرار أكوادها.
// حقول الظهور والترتيب تجهيز لتخصيص لاحق لكل مستخدم.

export type ModuleGroup = 'main' | 'more'

// مجموعات قائمة «المزيد» المنسدلة بترتيب عرضها
export type MoreModuleSection = 'dailyOperations' | 'administration' | 'system'

export const moreModuleSections: MoreModuleSection[] = [
  'dailyOperations',
  'administration',
  'system',
]

export interface SystemModule {
  id: string
  group: ModuleGroup
  // مجموعة العرض داخل قائمة «المزيد»؛ للوحدات الرئيسية لا حاجة له
  moreSection?: MoreModuleSection
  order: number
  // إظهار/إخفاء الوحدة: يُخصَّص لكل مستخدم مستقبلًا
  visible: boolean
  // هل الوحدة منفذة فعلًا؟ غير المنفذة تُعرض بصدق كقادمة قريبًا
  implemented: boolean
}

// الرئيسية ست وحدات فقط، وبقية الوحدات في «المزيد» مجمعة بمجموعاتها
// الأصناف مدمجة في المخزون، والموردون مدمجون مع العملاء،
// فلا وحدة مستقلة لهما في السجل
// نقل وحدة بين المجموعتين يكون بتغيير group هنا فقط
export const systemModules: SystemModule[] = [
  { id: 'accounting', group: 'main', order: 1, visible: true, implemented: false },
  { id: 'sales', group: 'main', order: 2, visible: true, implemented: false },
  { id: 'purchases', group: 'main', order: 3, visible: true, implemented: false },
  { id: 'inventory', group: 'main', order: 4, visible: true, implemented: false },
  { id: 'customers', group: 'main', order: 5, visible: true, implemented: false },
  { id: 'reports', group: 'main', order: 6, visible: true, implemented: false },
  { id: 'cashBanks', group: 'more', moreSection: 'dailyOperations', order: 1, visible: true, implemented: false },
  { id: 'expensesIncome', group: 'more', moreSection: 'dailyOperations', order: 2, visible: true, implemented: false },
  { id: 'usersPermissions', group: 'more', moreSection: 'administration', order: 3, visible: true, implemented: false },
  { id: 'companiesBranches', group: 'more', moreSection: 'administration', order: 4, visible: true, implemented: false },
  { id: 'auditLog', group: 'more', moreSection: 'administration', order: 5, visible: true, implemented: false },
  { id: 'settings', group: 'more', moreSection: 'system', order: 6, visible: true, implemented: false },
]

export function visibleModules(group: ModuleGroup): SystemModule[] {
  return systemModules
    .filter((m) => m.group === group && m.visible)
    .sort((a, b) => a.order - b.order)
}

export function findModule(id: string | undefined): SystemModule | undefined {
  return systemModules.find((m) => m.id === id)
}

export function modulePath(id: string): string {
  return `/modules/${id}`
}

// اختصارات الشاشة الرئيسية: سجل مركزي قابل للتوسع
// الاختصارات العشرون كلها داخل قائمة «المزيد» مجمعة بمجموعاتها،
// ولا قسم اختصارات مستقل في الشاشة؛ نقل اختصار بين المجموعات
// يكون بتغيير group هنا فقط.
// كل اختصار يفتح صفحته المؤقتة بعنوانه ووسم «قريبًا»، لأن شاشته لم تُبنَ بعد،
// وعند بناء الشاشة تحل محل الصفحة المؤقتة على المسار نفسه
// مفضلة الاختصار تُحفظ بمعرفه مسبوقًا بعلامة shortcut: حتى لا تختلط بمعرفات الوحدات
export type ShortcutGroup =
  | 'operations'
  | 'partiesInventory'
  | 'accountingReports'

// مجموعات الاختصارات داخل قائمة «المزيد» بترتيب عرضها
export const shortcutGroups: ShortcutGroup[] = [
  'operations',
  'partiesInventory',
  'accountingReports',
]

export interface HomeShortcut {
  id: string
  // الوحدة التي ينتمي إليها الاختصار تنظيميًا
  moduleId: string
  // مجموعة العرض داخل قائمة «المزيد»
  group: ShortcutGroup
  order: number
}

export const homeShortcuts: HomeShortcut[] = [
  // اختصارات العمليات
  { id: 'pointOfSale', moduleId: 'sales', group: 'operations', order: 1 },
  { id: 'purchaseInvoice', moduleId: 'purchases', group: 'operations', order: 2 },
  { id: 'salesReturn', moduleId: 'sales', group: 'operations', order: 3 },
  { id: 'purchaseReturn', moduleId: 'purchases', group: 'operations', order: 4 },
  { id: 'receiptVoucher', moduleId: 'cashBanks', group: 'operations', order: 5 },
  // اختصارات الأطراف والمخزون
  { id: 'products', moduleId: 'inventory', group: 'partiesInventory', order: 6 },
  { id: 'creditCustomers', moduleId: 'customers', group: 'partiesInventory', order: 7 },
  { id: 'suppliers', moduleId: 'customers', group: 'partiesInventory', order: 8 },
  { id: 'representative', moduleId: 'customers', group: 'partiesInventory', order: 9 },
  { id: 'stockBalance', moduleId: 'inventory', group: 'partiesInventory', order: 10 },
  { id: 'stocktaking', moduleId: 'inventory', group: 'partiesInventory', order: 11 },
  { id: 'barcodePrinting', moduleId: 'inventory', group: 'partiesInventory', order: 12 },
  // اختصارات الحسابات والتقارير
  { id: 'salaries', moduleId: 'expensesIncome', group: 'accountingReports', order: 13 },
  { id: 'expenses', moduleId: 'expensesIncome', group: 'accountingReports', order: 14 },
  { id: 'customerBalances', moduleId: 'customers', group: 'accountingReports', order: 15 },
  { id: 'representativeLedger', moduleId: 'accounting', group: 'accountingReports', order: 16 },
  { id: 'salesReport', moduleId: 'sales', group: 'accountingReports', order: 17 },
  { id: 'purchaseReport', moduleId: 'purchases', group: 'accountingReports', order: 18 },
  { id: 'profitLoss', moduleId: 'accounting', group: 'accountingReports', order: 19 },
  { id: 'generalLedger', moduleId: 'accounting', group: 'accountingReports', order: 20 },
]

export function findShortcut(id: string | undefined): HomeShortcut | undefined {
  return homeShortcuts.find((shortcut) => shortcut.id === id)
}

export function shortcutPath(id: string): string {
  return `/shortcuts/${id}`
}

// معرف الاختصار داخل قائمة المفضلة الموحدة مع الوحدات
export function shortcutFavoriteId(id: string): string {
  return `shortcut:${id}`
}

// بيانات بيئة العمل الحالية (Mock) حتى ربط الخادم
// الاسماء بمفاتيح ترجمة حتى تظهر بلغة الواجهة
export const currentContext = {
  userId: 'admin',
  userNameKey: 'home.userName',
  companyNameKey: 'home.companyName',
  branchNameKey: 'home.branchName',
  notificationsCount: 0,
}
