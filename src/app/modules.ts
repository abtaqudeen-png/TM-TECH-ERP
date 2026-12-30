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

// الرئيسية سبع وحدات، وبقية الوحدات في «المزيد» مجمعة بمجموعاتها
// الأصناف مدمجة في المخزون، والموردون مدمجون مع العملاء،
// فلا وحدة مستقلة لهما في السجل
// نقل وحدة بين المجموعتين يكون بتغيير group هنا فقط
export const systemModules: SystemModule[] = [
  { id: 'accounting', group: 'main', order: 1, visible: true, implemented: false },
  { id: 'journalEntries', group: 'main', order: 2, visible: true, implemented: true },
  { id: 'sales', group: 'main', order: 3, visible: true, implemented: true },
  { id: 'purchases', group: 'main', order: 4, visible: true, implemented: true },
  { id: 'inventory', group: 'main', order: 5, visible: true, implemented: false },
  { id: 'customers', group: 'main', order: 6, visible: true, implemented: true },
  { id: 'reports', group: 'main', order: 7, visible: true, implemented: false },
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
// الاختصارات كلها داخل قائمة «المزيد» مجمعة بمجموعاتها،
// منها عشرون من أزرار شاشة Tocnostan الرئيسية وخمسة عشر من قوائمها العلوية،
// ولا قسم اختصارات مستقل في الشاشة؛ نقل اختصار بين المجموعات
// يكون بتغيير group هنا فقط.
// كل اختصار يفتح صفحته المؤقتة بعنوانه ووسم «قريبًا»، لأن شاشته لم تُبنَ بعد،
// وعند بناء الشاشة تحل محل الصفحة المؤقتة على المسار نفسه
// مفضلة الاختصار تُحفظ بمعرفه مسبوقًا بعلامة shortcut: حتى لا تختلط بمعرفات الوحدات
export type ShortcutGroup =
  | 'operations'
  | 'partiesInventory'
  | 'accountingReports'
  | 'tools'

// مجموعات الاختصارات داخل قائمة «المزيد» بترتيب عرضها
export const shortcutGroups: ShortcutGroup[] = [
  'operations',
  'partiesInventory',
  'accountingReports',
  'tools',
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
  { id: 'paymentVoucher', moduleId: 'cashBanks', group: 'operations', order: 6 },
  { id: 'salesInvoices', moduleId: 'sales', group: 'operations', order: 7 },
  { id: 'purchaseInvoices', moduleId: 'purchases', group: 'operations', order: 8 },
  // اختصارات الأطراف والمخزون
  { id: 'products', moduleId: 'inventory', group: 'partiesInventory', order: 9 },
  { id: 'creditCustomers', moduleId: 'customers', group: 'partiesInventory', order: 10 },
  { id: 'suppliers', moduleId: 'customers', group: 'partiesInventory', order: 11 },
  { id: 'representative', moduleId: 'customers', group: 'partiesInventory', order: 12 },
  { id: 'stockBalance', moduleId: 'inventory', group: 'partiesInventory', order: 13 },
  { id: 'stocktaking', moduleId: 'inventory', group: 'partiesInventory', order: 14 },
  { id: 'barcodePrinting', moduleId: 'inventory', group: 'partiesInventory', order: 15 },
  { id: 'addCustomer', moduleId: 'customers', group: 'partiesInventory', order: 16 },
  { id: 'addSupplier', moduleId: 'customers', group: 'partiesInventory', order: 17 },
  { id: 'addRepresentative', moduleId: 'customers', group: 'partiesInventory', order: 18 },
  { id: 'itemMovementStatement', moduleId: 'inventory', group: 'partiesInventory', order: 19 },
  { id: 'itemSales', moduleId: 'sales', group: 'partiesInventory', order: 20 },
  // اختصارات الحسابات والتقارير
  { id: 'salaries', moduleId: 'expensesIncome', group: 'accountingReports', order: 21 },
  { id: 'expenses', moduleId: 'expensesIncome', group: 'accountingReports', order: 22 },
  { id: 'customerBalances', moduleId: 'customers', group: 'accountingReports', order: 23 },
  { id: 'representativeLedger', moduleId: 'accounting', group: 'accountingReports', order: 24 },
  { id: 'salesReport', moduleId: 'sales', group: 'accountingReports', order: 25 },
  { id: 'purchaseReport', moduleId: 'purchases', group: 'accountingReports', order: 26 },
  { id: 'profitLoss', moduleId: 'accounting', group: 'accountingReports', order: 27 },
  { id: 'generalLedger', moduleId: 'accounting', group: 'accountingReports', order: 28 },
  { id: 'expensesReport', moduleId: 'expensesIncome', group: 'accountingReports', order: 29 },
  { id: 'customerStatement', moduleId: 'customers', group: 'accountingReports', order: 30 },
  { id: 'supplierStatement', moduleId: 'customers', group: 'accountingReports', order: 31 },
  { id: 'representativeStatement', moduleId: 'accounting', group: 'accountingReports', order: 32 },
  { id: 'itemProfits', moduleId: 'reports', group: 'accountingReports', order: 33 },
  // اختصارات الأدوات
  { id: 'itemsExcelTransfer', moduleId: 'inventory', group: 'tools', order: 34 },
  { id: 'customersExcelTransfer', moduleId: 'customers', group: 'tools', order: 35 },
  // العملات تُحدد من هنا لاحقًا: اختصار بصفحة «قريبًا» حتى تُبنى شاشتها
  { id: 'currencies', moduleId: 'settings', group: 'tools', order: 36 },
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
