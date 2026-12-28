// مزود وضع المظهر: يحفظ الاختيار محليًا ويقود متغيرات CSS الداكنة
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import {
  ThemeModeContext,
  getStoredThemeMode,
  themeModeStorageKey,
} from './theme-mode'
import type { ThemeMode } from './theme-mode'

function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(getStoredThemeMode)

  // سمة على جذر المستند تقود متغيرات CSS الداكنة في index.css
  useEffect(() => {
    document.documentElement.dataset.theme = mode
  }, [mode])

  const toggleMode = useCallback(() => {
    setMode((current) => {
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem(themeModeStorageKey, next)
      } catch {
        // تعذر الحفظ لا يكسر الواجهة في الجلسة الحالية
      }
      return next
    })
  }, [])

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      {children}
    </ThemeModeContext.Provider>
  )
}

export default ThemeModeProvider
