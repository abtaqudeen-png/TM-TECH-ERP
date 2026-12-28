// تبويبات الصفحات المفتوحة كبرامج سطح المكتب
// الرئيسية تبويب ثابت لا يُغلق، وفتح صفحة مفتوحة يفعّل تبويبها لا يكرره،
// والتبويبات تُحفظ محليًا وتُستعاد عند إعادة التحميل
import { findModule, findShortcut } from './modules'

export const HOME_PATH = '/'
const STORAGE_KEY = 'tm-tech-erp-open-tabs'

// الصفحات القابلة للتبويب: الرئيسية ووحدات واختصارات معروفة فقط
export function isTabbablePath(path: string): boolean {
  if (path === HOME_PATH) return true
  const moduleMatch = path.match(/^\/modules\/([^/]+)$/)
  if (moduleMatch) return findModule(moduleMatch[1]) !== undefined
  const shortcutMatch = path.match(/^\/shortcuts\/([^/]+)$/)
  if (shortcutMatch) return findShortcut(shortcutMatch[1]) !== undefined
  return false
}

export function loadTabs(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    const paths = Array.isArray(parsed)
      ? parsed.filter(
          (path): path is string =>
            typeof path === 'string' && isTabbablePath(path),
        )
      : []
    return [HOME_PATH, ...paths.filter((path) => path !== HOME_PATH)]
  } catch {
    return [HOME_PATH]
  }
}

export function saveTabs(paths: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(paths))
  } catch {
    // التخزين المحلي غير متاح: التبويبات تعمل في الجلسة فقط
  }
}

// إضافة صفحة للتبويبات دون تكرار
export function openTab(paths: string[], path: string): string[] {
  if (!isTabbablePath(path) || paths.includes(path)) return paths
  return [...paths, path]
}

// إغلاق تبويب: الرئيسية لا تُغلق، وإغلاق النشط ينتقل لأقرب تبويب
export function closeTab(
  paths: string[],
  path: string,
  activePath: string,
): { paths: string[]; nextActive: string } {
  if (path === HOME_PATH || !paths.includes(path)) {
    return { paths, nextActive: activePath }
  }
  const index = paths.indexOf(path)
  const nextPaths = paths.filter((item) => item !== path)
  const nextActive =
    activePath === path
      ? (nextPaths[index] ?? nextPaths[index - 1] ?? HOME_PATH)
      : activePath
  return { paths: nextPaths, nextActive }
}
