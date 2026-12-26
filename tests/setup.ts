
// أدوات فحص عناصر الواجهة
import '@testing-library/jest-dom/vitest'

// أدوات تنظيف الاختبارات
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// تهيئة الترجمة بلغة الاختبار الافتراضية قبل أي اختبار
import { initI18n } from '../src/i18n'

await initI18n()

// محاكاة ResizeObserver لأن jsdom لا يوفرها افتراضيًا
class ResizeObserverMock {
  observe() {}

  unobserve() {}

  disconnect() {}
}

// توفير ResizeObserver لمكونات Ant Design أثناء الاختبار
globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver

// تنظيف الصفحة تلقائيًا بعد انتهاء كل اختبار
afterEach(() => {
  cleanup()
})
