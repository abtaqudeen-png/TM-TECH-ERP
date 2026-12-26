// بدء التطبيق يفتح شاشة تسجيل الدخول أولًا دائمًا في مرحلة إنشاء الشاشات
import { describe, expect, it, vi } from 'vitest'

describe('مسار بدء التطبيق', () => {
  it('يبدأ من /login حتى لو كان الرابط على الرئيسية', async () => {
    window.history.replaceState(null, '', '#/')
    vi.resetModules()
    const { router } = await import('../../src/app/routes')
    expect(window.location.hash).toBe('#/login')
    expect(router.state.location.pathname).toBe('/login')
  }, 20000)
})
