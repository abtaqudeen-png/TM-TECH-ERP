// سجل اختصارات لوحة المفاتيح المركزي
// أساس العمل بالكيبورد: معنى ثابت لكل زر وظيفة في النظام كله،
// وإضافة اختصار أو تغيير مفتاحه يكون هنا فقط، ومنه تتولد نافذة
// المساعدة وتلميحات قائمة «المزيد» تلقائيًا دون تكرار.
// ما لا شاشة له بعد يفتح صفحة «قريبًا» الحالية بصدق،
// والحفظ والطباعة والتحديث بلا مستند مفتوح تنبيه صادق لا ادعاء.

export type KeyboardAction =
  // فتح صفحة اختصار موجودة في سجل الاختصارات (قريبًا حتى تُبنى شاشتها)
  | { type: 'shortcut'; shortcutId: string }
  // انتقال مباشر لمسار شاشة منفذة، كفاتورة جديدة بـ F2 وF3
  | { type: 'path'; path: string }
  // فعل داخل الشاشة المفتوحة نفسها: جديد، بحث، حفظ، ترحيل، طباعة
  | { type: 'pageAction'; actionId: string }
  // بحث شامل وانتقال سريع
  | { type: 'search' }
  // نافذة مساعدة الاختصارات
  | { type: 'help' }
  // تنبيه مترجم صادق لفعل لا مستند له بعد
  | { type: 'notice'; messageKey: string }
  // تبديل ملء الشاشة
  | { type: 'fullscreen' }

export interface KeyboardShortcut {
  id: string
  // المفتاح كما يصل في حدث لوحة المفاتيح
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
  // النص المعروض للمستخدم في المساعدة والتلميحات
  displayKeys: string
  // نطاق العمل: عام في النظام كله حاليًا، وشاشة مستقبلًا عند بناء المستندات
  scope: 'global'
  // مفتاح ترجمة وصف الاختصار في نافذة المساعدة
  descriptionKey: string
  action: KeyboardAction
}

export const keyboardShortcuts: KeyboardShortcut[] = [
  {
    id: 'pointOfSale',
    key: 'F1',
    displayKeys: 'F1',
    scope: 'global',
    descriptionKey: 'keyboard.actions.pointOfSale',
    action: { type: 'shortcut', shortcutId: 'pointOfSale' },
  },
  {
    id: 'salesInvoice',
    key: 'F2',
    displayKeys: 'F2',
    scope: 'global',
    descriptionKey: 'keyboard.actions.salesInvoice',
    action: { type: 'path', path: '/modules/sales?new=1' },
  },
  {
    id: 'purchaseInvoice',
    key: 'F3',
    displayKeys: 'F3',
    scope: 'global',
    descriptionKey: 'keyboard.actions.purchaseInvoice',
    action: { type: 'path', path: '/modules/purchases?new=1' },
  },
  {
    id: 'globalSearch',
    key: 'F4',
    displayKeys: 'F4',
    scope: 'global',
    descriptionKey: 'keyboard.actions.globalSearch',
    action: { type: 'search' },
  },
  {
    id: 'refresh',
    key: 'F5',
    displayKeys: 'F5',
    scope: 'global',
    descriptionKey: 'keyboard.actions.refresh',
    action: { type: 'notice', messageKey: 'keyboard.refreshUnavailable' },
  },
  {
    id: 'receiptVoucher',
    key: 'F6',
    displayKeys: 'F6',
    scope: 'global',
    descriptionKey: 'keyboard.actions.receiptVoucher',
    action: { type: 'shortcut', shortcutId: 'receiptVoucher' },
  },
  {
    id: 'paymentVoucher',
    key: 'F7',
    displayKeys: 'F7',
    scope: 'global',
    descriptionKey: 'keyboard.actions.paymentVoucher',
    action: { type: 'shortcut', shortcutId: 'paymentVoucher' },
  },
  {
    id: 'stockBalance',
    key: 'F8',
    displayKeys: 'F8',
    scope: 'global',
    descriptionKey: 'keyboard.actions.stockBalance',
    action: { type: 'shortcut', shortcutId: 'stockBalance' },
  },
  {
    id: 'save',
    key: 'F9',
    displayKeys: 'F9',
    scope: 'global',
    descriptionKey: 'keyboard.actions.save',
    action: { type: 'pageAction', actionId: 'saveDocument' },
  },
  {
    id: 'saveAndPrint',
    key: 'F10',
    displayKeys: 'F10',
    scope: 'global',
    descriptionKey: 'keyboard.actions.postDocument',
    action: { type: 'pageAction', actionId: 'postDocument' },
  },
  {
    id: 'fullscreen',
    key: 'F11',
    displayKeys: 'F11',
    scope: 'global',
    descriptionKey: 'keyboard.actions.fullscreen',
    action: { type: 'fullscreen' },
  },
  {
    id: 'help',
    key: 'F12',
    displayKeys: 'F12',
    scope: 'global',
    descriptionKey: 'keyboard.actions.help',
    action: { type: 'help' },
  },
  {
    id: 'quickSearch',
    key: 'k',
    ctrl: true,
    displayKeys: 'Ctrl+K',
    scope: 'global',
    descriptionKey: 'keyboard.actions.quickSearch',
    action: { type: 'search' },
  },
  {
    id: 'helpQuestion',
    key: '?',
    displayKeys: '؟',
    scope: 'global',
    descriptionKey: 'keyboard.actions.help',
    action: { type: 'help' },
  },
  {
    id: 'saveCtrl',
    key: 's',
    ctrl: true,
    displayKeys: 'Ctrl+S',
    scope: 'global',
    descriptionKey: 'keyboard.actions.save',
    action: { type: 'pageAction', actionId: 'saveDocument' },
  },
  {
    id: 'printCtrl',
    key: 'p',
    ctrl: true,
    displayKeys: 'Ctrl+P',
    scope: 'global',
    descriptionKey: 'keyboard.actions.print',
    action: { type: 'pageAction', actionId: 'printDocument' },
  },
  {
    // فاتورة أو مستند جديد داخل الشاشة المفتوحة دون ماوس
    id: 'newDocument',
    key: 'n',
    alt: true,
    displayKeys: 'Alt+N',
    scope: 'global',
    descriptionKey: 'keyboard.actions.newDocument',
    action: { type: 'pageAction', actionId: 'newDocument' },
  },
  {
    // مورد جديد داخل شاشة العملاء والموردين دون ماوس
    id: 'newSupplierDocument',
    key: 'n',
    alt: true,
    shift: true,
    displayKeys: 'Alt+Shift+N',
    scope: 'global',
    descriptionKey: 'keyboard.actions.newSupplier',
    action: { type: 'pageAction', actionId: 'newSupplierDocument' },
  },
  {
    // تركيز خانة بحث الشاشة المفتوحة
    id: 'focusSearch',
    key: 'f',
    alt: true,
    displayKeys: 'Alt+F',
    scope: 'global',
    descriptionKey: 'keyboard.actions.focusSearch',
    action: { type: 'pageAction', actionId: 'focusSearch' },
  },
]

// مطابقة حدث لوحة مفاتيح باختصار مسجل، مع احترام المعدِّلات
export function matchKeyboardShortcut(
  event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>,
): KeyboardShortcut | undefined {
  // Alt مسموح فقط للاختصارات المعلنة به في السجل
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  return keyboardShortcuts.find((shortcut) => {
    const shortcutKey =
      shortcut.key.length === 1 ? shortcut.key.toLowerCase() : shortcut.key
    if (shortcutKey !== key) return false
    // Ctrl على ويندوز ولينكس وCmd على ماك بالمعنى نفسه
    const wantsCtrl = shortcut.ctrl === true
    if (wantsCtrl !== (event.ctrlKey || event.metaKey)) return false
    if ((shortcut.alt === true) !== event.altKey) return false
    // Shift يجب أن يطابق المعلن حتى لا يبتلع Alt+N اختصار Alt+Shift+N،
    // وعلامة الاستفهام تأتي مع Shift في أغلب التخطيطات فلا نشترط غيابه لها
    if (shortcut.key !== '?' && (shortcut.shift === true) !== event.shiftKey) {
      return false
    }
    return true
  })
}

// زر الوظيفة المرتبط باختصار قائمة «المزيد» إن وجد، لتلميحه بجانب عنوانه
export function functionKeyForShortcut(shortcutId: string): string | undefined {
  // F2 وF3 يفتحان فاتورة جديدة مباشرة في شاشتي الفواتير المنفذتين
  if (shortcutId === 'salesInvoices') return 'F2'
  if (shortcutId === 'purchaseInvoices' || shortcutId === 'purchaseInvoice')
    return 'F3'
  return keyboardShortcuts.find(
    (shortcut) =>
      shortcut.action.type === 'shortcut' &&
      shortcut.action.shortcutId === shortcutId &&
      /^F\d+$/.test(shortcut.displayKeys),
  )?.displayKeys
}

// هل موضع التركيز الحالي موضع كتابة؟ عندها لا تسرق الاختصارات الحروف
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}
