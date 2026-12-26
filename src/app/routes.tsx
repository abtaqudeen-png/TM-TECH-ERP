// نظام مسارات التطبيق (Routing)
// HashRouter لأن التطبيق سيعمل داخل Tauri دون خادم ويب،
// وكل صفحة تُحمَّل عند الحاجة فقط (Lazy Loading).
import { createHashRouter, Navigate } from 'react-router'
import type { RouteObject } from 'react-router'

import { isAuthenticated } from './auth'
import AppLayout from './layout/AppLayout'
import PageLoading from './layout/PageLoading'
import RouteErrorPage from './pages/RouteErrorPage'

// عند إضافة شاشة جديدة: أضفها هنا بتحميل كسول،
// وعنصر تنقل مقابلًا في AppLayout
export const appRoutes: RouteObject[] = [
  {
    // شاشة الدخول خارج الهيكل العام
    path: '/login',
    HydrateFallback: PageLoading,
    errorElement: <RouteErrorPage />,
    lazy: async () => {
      const page = await import('./pages/LoginPage')
      return { Component: page.default }
    },
  },
  {
    path: '/',
    // غير المسجل يُوجَّه لشاشة الدخول قبل عرض الهيكل
    element: isAuthenticated() ? <AppLayout /> : <Navigate to="/login" replace />,
    HydrateFallback: PageLoading,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: async () => {
          const page = await import('./pages/HomePage')
          return { Component: page.default }
        },
      },
      {
        path: '*',
        lazy: async () => {
          const page = await import('./pages/NotFoundPage')
          return { Component: page.default }
        },
      },
    ],
  },
]

export const router = createHashRouter(appRoutes)
