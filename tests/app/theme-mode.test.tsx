// اختبارات وضع المظهر: الفاتح افتراضي، والتبديل يُحفظ ويُستعاد
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import ThemeModeProvider from '../../src/app/ThemeModeProvider'
import {
  getStoredThemeMode,
  themeModeStorageKey,
} from '../../src/app/theme-mode'
import ThemeModeToggle from '../../src/components/ui/ThemeModeToggle'
import { changeLanguage } from '../../src/i18n'

function renderToggle() {
  return render(
    <ThemeModeProvider>
      <ThemeModeToggle />
    </ThemeModeProvider>,
  )
}

describe('وضع المظهر فاتح/مظلم', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    delete document.documentElement.dataset.theme
    await changeLanguage('ar')
  })

  it('الفاتح هو الافتراضي دون أي اختيار محفوظ', () => {
    expect(getStoredThemeMode()).toBe('light')
    renderToggle()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(
      screen.getByRole('button', { name: 'التبديل إلى الوضع المظلم' }),
    ).toBeInTheDocument()
  })

  it('التبديل إلى المظلم يُحفظ محليًا ويُستعاد عند التحميل', async () => {
    const user = userEvent.setup()
    const first = renderToggle()
    await user.click(
      screen.getByRole('button', { name: 'التبديل إلى الوضع المظلم' }),
    )
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(window.localStorage.getItem(themeModeStorageKey)).toBe('dark')
    expect(
      screen.getByRole('button', { name: 'التبديل إلى الوضع الفاتح' }),
    ).toHaveAttribute('aria-pressed', 'true')

    // تحميل جديد يستعيد المظلم المحفوظ
    first.unmount()
    renderToggle()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('قيمة محفوظة تالفة تعود إلى الفاتح الافتراضي', () => {
    window.localStorage.setItem(themeModeStorageKey, 'broken')
    expect(getStoredThemeMode()).toBe('light')
  })
})
