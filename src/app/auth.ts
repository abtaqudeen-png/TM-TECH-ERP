// خدمة مصادقة محاكاة للواجهة فقط (Frontend) دون خادم أو قاعدة بيانات
// تُستبدل لاحقًا بطلبات API حقيقية دون تغيير شاشة الدخول نفسها

export const appVersion = '0.1.0' // يطابق إصدار Tauri في tauri.conf.json

const sessionKey = 'tm-tech-erp-session'

// حساب المحاكاة التجريبي الموثق في README
export const demoCredentials = { username: 'admin', password: 'admin123' }

// بنية جاهزة مستقبلًا: اختيار الشركة والفرع والمصادقة الثنائية
// تُملأ من الخادم لاحقًا، ولا تُعرض في الواجهة حاليًا حتى لا تزدحم
export interface LoginContext {
  companyId?: string
  branchId?: string
  mfaRequired?: boolean
}

export interface LoginResult {
  ok: boolean
  context?: LoginContext
}

// محاكاة تسجيل الدخول مع تأخير قصير لإظهار حالة التحميل
export function login(
  username: string,
  password: string,
  remember: boolean,
): Promise<LoginResult> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const ok =
        username.trim().toLowerCase() === demoCredentials.username &&
        password === demoCredentials.password
      if (ok) {
        // «تذكرني» يحفظ الجلسة محليًا، وبدونه تبقى لجلسة النافذة فقط
        const storage = remember ? window.localStorage : window.sessionStorage
        const other = remember ? window.sessionStorage : window.localStorage
        try {
          storage.setItem(sessionKey, username.trim())
          other.removeItem(sessionKey)
        } catch {
          // تعذر الحفظ لا يمنع الدخول في الجلسة الحالية
        }
      }
      resolve({ ok, context: ok ? { mfaRequired: false } : undefined })
    }, 600)
  })
}

// هل توجد جلسة محاكاة محفوظة؟
export function isAuthenticated(): boolean {
  try {
    return Boolean(
      window.localStorage.getItem(sessionKey) ??
        window.sessionStorage.getItem(sessionKey),
    )
  } catch {
    return false
  }
}

export function logout(): void {
  try {
    window.localStorage.removeItem(sessionKey)
    window.sessionStorage.removeItem(sessionKey)
  } catch {
    // لا شيء يلزم عند تعذر الوصول للتخزين
  }
}
