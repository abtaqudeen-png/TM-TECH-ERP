// وضع المظهر فاتح/مظلم: الفاتح افتراضي كما هو، والاختيار يُحفظ محليًا
import { createContext, useContext } from 'react'

export type ThemeMode = 'light' | 'dark'

export const themeModeStorageKey = 'tm-tech-erp-theme-mode'

// قراءة الوضع المحفوظ مع حماية من قيمة تالفة؛ الافتراضي فاتح دائمًا
export function getStoredThemeMode(): ThemeMode {
  try {
    return window.localStorage.getItem(themeModeStorageKey) === 'dark'
      ? 'dark'
      : 'light'
  } catch {
    return 'light'
  }
}

export interface ThemeModeContextValue {
  mode: ThemeMode
  toggleMode: () => void
}

export const ThemeModeContext = createContext<ThemeModeContextValue>({
  mode: 'light',
  toggleMode: () => undefined,
})

export function useThemeMode(): ThemeModeContextValue {
  return useContext(ThemeModeContext)
}
