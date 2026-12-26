// نظام مسارات التطبيق (Routing)
// HashRouter لأن التطبيق سيعمل داخل Tauri دون خادم ويب،
// وكل صفحة تُحمَّل عند الحاجة فقط (Lazy Loading).
import { createHashRouter } from 'react-router'
import type { RouteObject } from 'react-router'

import AppLayout from './layout/AppLayout'
import PageLoading from './layout/PageLoading'
import RouteErrorPage from './pages/RouteErrorPage'

// عند إضافة شاشة جديدة: أضفها هنا بتحميل كسول،
// وعنصر تنقل مقابلًا في AppLayout
export const appRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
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
