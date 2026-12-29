// نظام مسارات التطبيق (Routing)
// HashRouter لأن التطبيق سيعمل داخل Tauri دون خادم ويب،
// وكل صفحة تُحمَّل عند الحاجة فقط (Lazy Loading).
import { createHashRouter } from 'react-router'
import type { RouteObject } from 'react-router'

import AppLayout from './layout/AppLayout'
import PageLoading from './layout/PageLoading'
import RouteErrorPage from './pages/errors/RouteErrorPage'

// عند إضافة شاشة جديدة: أضفها هنا بتحميل كسول،
// وعنصر تنقل مقابلًا في AppLayout
export const appRoutes: RouteObject[] = [
  {
    // شاشة الدخول خارج الهيكل العام
    path: '/login',
    HydrateFallback: PageLoading,
    errorElement: <RouteErrorPage />,
    lazy: async () => {
      const page = await import('./pages/login/LoginPage')
      return { Component: page.default }
    },
  },
  {
    path: '/',
    // لا حماية مسارات حاليًا: مرحلة إنشاء الشاشات والواجهات فقط
    element: <AppLayout />,
    HydrateFallback: PageLoading,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: async () => {
          const page = await import('./pages/home/HomePage')
          return { Component: page.default }
        },
      },
      {
        // شاشة القيود اليومية المنفذة، قبل مسار الوحدات المؤقت
        path: 'modules/journalEntries',
        lazy: async () => {
          const page = await import('./pages/journal-entries/JournalEntriesPage')
          return { Component: page.default }
        },
      },
      {
        // شاشتا فواتير المبيعات والمشتريات المنفذتان
        path: 'modules/sales',
        lazy: async () => {
          const page = await import('./pages/invoices/SalesInvoicesPage')
          return { Component: page.default }
        },
      },
      {
        path: 'modules/purchases',
        lazy: async () => {
          const page = await import('./pages/invoices/PurchaseInvoicesPage')
          return { Component: page.default }
        },
      },
      {
        // اختصارا فواتير المبيعات والمشتريات يفتحان شاشتيهما نفسهما
        path: 'shortcuts/salesInvoices',
        lazy: async () => {
          const page = await import('./pages/invoices/SalesInvoicesPage')
          return { Component: page.default }
        },
      },
      {
        path: 'shortcuts/purchaseInvoices',
        lazy: async () => {
          const page = await import('./pages/invoices/PurchaseInvoicesPage')
          return { Component: page.default }
        },
      },
      {
        path: 'shortcuts/purchaseInvoice',
        lazy: async () => {
          const page = await import('./pages/invoices/PurchaseInvoicesPage')
          return { Component: page.default }
        },
      },
      {
        // صفحة وحدة مؤقتة صادقة حتى تنفيذ شاشاتها
        path: 'modules/:moduleId',
        lazy: async () => {
          const page = await import('./pages/modules/ModulePage')
          return { Component: page.default }
        },
      },
      {
        // صفحة اختصار مؤقتة بعنوانه ووسم «قريبًا» حتى تنفيذ شاشته
        path: 'shortcuts/:shortcutId',
        lazy: async () => {
          const page = await import('./pages/shortcuts/ShortcutPage')
          return { Component: page.default }
        },
      },
      {
        path: '*',
        lazy: async () => {
          const page = await import('./pages/errors/NotFoundPage')
          return { Component: page.default }
        },
      },
    ],
  },
]

// بدء التطبيق يفتح شاشة تسجيل الدخول أولًا دائمًا في هذه المرحلة،
// ثم الضغط على زر الدخول ينقل إلى الشاشة الرئيسية دون أي قيود
if (typeof window !== 'undefined' && window.location.hash !== '#/login') {
  window.history.replaceState(null, '', '#/login')
}

export const router = createHashRouter(appRoutes)
