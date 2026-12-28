// بحث الشاشات الموحد: منطق واحد للبحث الظاهر في الرئيسية وبحث Ctrl+K
// يبحث في الوحدات الاثنتي عشرة والاختصارات الخمسة والثلاثين بعناوينها المترجمة
import { homeShortcuts, modulePath, shortcutPath, systemModules } from './modules'

export interface SearchItem {
  id: string
  title: string
  group: string
  path: string
}

type Translate = (key: string) => string

// تطبيع متسامح: همزات وتاء مربوطة وألف مقصورة وتشكيل، ببساطة دون مكتبة
export function normalizeSearchText(text: string): string {
  return text
    .toLocaleLowerCase()
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim()
}

export function buildSearchItems(t: Translate): SearchItem[] {
  const modules = systemModules
    .filter((m) => m.visible)
    .map((m) => ({
      id: `module:${m.id}`,
      title: t(`modules.${m.id}.title`),
      group: t('home.modules'),
      path: modulePath(m.id),
    }))
  const shortcuts = [...homeShortcuts]
    .sort((a, b) => a.order - b.order)
    .map((shortcut) => ({
      id: `shortcut:${shortcut.id}`,
      title: t(`home.shortcuts.${shortcut.id}`),
      group: t(`home.shortcutGroups.${shortcut.group}`),
      path: shortcutPath(shortcut.id),
    }))
  return [...modules, ...shortcuts]
}

export function filterSearchItems(
  items: SearchItem[],
  query: string,
): SearchItem[] {
  const normalized = normalizeSearchText(query)
  if (!normalized) return items
  return items.filter((item) =>
    normalizeSearchText(item.title).includes(normalized),
  )
}
