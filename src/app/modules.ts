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

// بيانات بيئة العمل الحالية (Mock) حتى ربط الخادم
// الاسماء بمفاتيح ترجمة حتى تظهر بلغة الواجهة
export const currentContext = {
  userId: 'admin',
  userNameKey: 'home.userName',
  companyNameKey: 'home.companyName',
  branchNameKey: 'home.branchName',
  notificationsCount: 0,
}
