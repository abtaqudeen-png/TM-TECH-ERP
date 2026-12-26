// خدمة المفضلة: منطق وتخزين معزولان عن الواجهة
// التخزين الحالي محلي لكل مستخدم، ويمكن استبدال هذه الخدمة
// بتنفيذ Backend لاحقًا دون تغيير الشاشات المستهلكة لها.

export interface FavoritesStore {
  list(userId: string): string[]
  add(userId: string, moduleId: string): string[]
  remove(userId: string, moduleId: string): string[]
  toggle(userId: string, moduleId: string): string[]
  move(userId: string, moduleId: string, direction: -1 | 1): string[]
  isFavorite(userId: string, moduleId: string): boolean
}

const storagePrefix = 'tm-tech-erp-favorites:'

function storageKey(userId: string): string {
  return `${storagePrefix}${userId}`
}

// قراءة قائمة المستخدم مع حماية من بيانات تالفة
function read(userId: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey(userId))
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : []
  } catch {
    return []
  }
}

function write(userId: string, ids: string[]): string[] {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(ids))
  } catch {
    // تعذر الحفظ لا يكسر الواجهة في الجلسة الحالية
  }
  return ids
}

export const favoritesStore: FavoritesStore = {
  list: (userId) => read(userId),

  add(userId, moduleId) {
    const ids = read(userId)
    return ids.includes(moduleId) ? ids : write(userId, [...ids, moduleId])
  },

  remove(userId, moduleId) {
    return write(userId, read(userId).filter((id) => id !== moduleId))
  },

  toggle(userId, moduleId) {
    return read(userId).includes(moduleId)
      ? this.remove(userId, moduleId)
      : this.add(userId, moduleId)
  },

  // إعادة الترتيب بخطوة واحدة لأعلى أو لأسفل مع حماية الحدود
  move(userId, moduleId, direction) {
    const ids = [...read(userId)]
    const index = ids.indexOf(moduleId)
    const target = index + direction
    if (index < 0 || target < 0 || target >= ids.length) return ids
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    return write(userId, ids)
  },

  isFavorite: (userId, moduleId) => read(userId).includes(moduleId),
}
