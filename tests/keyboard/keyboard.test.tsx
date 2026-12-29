// اختبارات أساس العمل بالكيبورد: أزرار الوظائف والبحث والمساعدة والتركيز
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import KeyboardLayer from '../../src/app/KeyboardLayer'
import {
  functionKeyForShortcut,
  keyboardShortcuts,
} from '../../src/app/keyboard-shortcuts'
import { changeLanguage } from '../../src/i18n'

function LocationProbe() {
  const location = useLocation()
  return <div>المسار:{location.pathname}</div>
}

function renderLayer() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <KeyboardLayer />
      <button type="button">زر البداية</button>
      <input aria-label="حقل كتابة" />
      <LocationProbe />
      <Routes>
        <Route path="/" element={<div>الرئيسية</div>} />
        <Route path="/shortcuts/:shortcutId" element={<div>صفحة اختصار</div>} />
        <Route path="/modules/:moduleId" element={<div>صفحة وحدة</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('أساس العمل بالكيبورد', () => {
  beforeEach(async () => {
    await changeLanguage('ar')
  })

  it('السجل المركزي بمعرفات فريدة وخريطة وظائف كاملة', () => {
    expect(new Set(keyboardShortcuts.map((s) => s.id)).size).toBe(
      keyboardShortcuts.length,
    )
    const functionKeys = keyboardShortcuts
      .map((s) => s.displayKeys)
      .filter((key) => /^F\d+$/.test(key))
    expect(functionKeys).toEqual([
      'F1', 'F2', 'F3', 'F4', 'F5', 'F6',
      'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
    ])
    expect(functionKeyForShortcut('pointOfSale')).toBe('F1')
    expect(functionKeyForShortcut('receiptVoucher')).toBe('F6')
    expect(functionKeyForShortcut('products')).toBeUndefined()
  })

  it('F1 يفتح نقطة بيع وF6 سند قبض', async () => {
    const user = userEvent.setup()
    renderLayer()
    await user.keyboard('{F1}')
    expect(screen.getByText('المسار:/shortcuts/pointOfSale')).toBeInTheDocument()
    await user.keyboard('{F6}')
    expect(screen.getByText('المسار:/shortcuts/receiptVoucher')).toBeInTheDocument()
  })

  it('F12 وعلامة الاستفهام يفتحان مساعدة متولدة من السجل', async () => {
    const user = userEvent.setup()
    renderLayer()
    await user.keyboard('{F12}')
    expect(await screen.findByText('اختصارات لوحة المفاتيح')).toBeInTheDocument()
    expect(screen.getByText('نقطة بيع')).toBeInTheDocument()
    expect(screen.getByText('Ctrl+K')).toBeInTheDocument()
  })

  it('علامة الاستفهام وحدها تفتح المساعدة', async () => {
    const user = userEvent.setup()
    renderLayer()
    await user.keyboard('?')
    expect(await screen.findByText('اختصارات لوحة المفاتيح')).toBeInTheDocument()
    expect(screen.getByText('F12')).toBeInTheDocument()
  })

  it('Ctrl+K يفتح البحث والأسهم وEnter تنقل', async () => {
    const user = userEvent.setup()
    renderLayer()
    await user.keyboard('{Control>}k{/Control}')
    expect(
      await screen.findByText('بحث شامل وانتقال سريع'),
    ).toBeInTheDocument()
    // الوحدات أولًا: الحسابات ثم القيود اليومية، والسهم لأسفل يختار القيود اليومية
    await user.keyboard('{ArrowDown}{Enter}')
    expect(screen.getByText('المسار:/modules/journalEntries')).toBeInTheDocument()
  })

  it('البحث بالكتابة يصل لاختصار من الخمسة والثلاثين', async () => {
    const user = userEvent.setup()
    renderLayer()
    await user.keyboard('{Control>}k{/Control}')
    const input = await screen.findByPlaceholderText('ابحث عن شاشة أو وحدة…')
    await user.type(input, 'دفتر الأستاذ')
    await user.keyboard('{Enter}')
    expect(screen.getByText('المسار:/shortcuts/generalLedger')).toBeInTheDocument()
  })

  it('الحروف لا تُسرق أثناء الكتابة، وأزرار الوظائف وCtrl تعمل دون ماوس', async () => {
    const user = userEvent.setup()
    renderLayer()
    const input = screen.getByLabelText('حقل كتابة')
    await user.click(input)
    await user.keyboard('?')
    expect(screen.getByText('المسار:/')).toBeInTheDocument()
    expect(screen.queryByText('اختصارات لوحة المفاتيح')).not.toBeInTheDocument()
    // Ctrl+K يفتح البحث حتى والتركيز في حقل كتابة
    await user.keyboard('{Control>}k{/Control}')
    expect(await screen.findByText('بحث شامل وانتقال سريع')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    // F1 يعمل أثناء الكتابة لينتقل المحاسب دون ماوس
    input.focus()
    await user.keyboard('{F1}')
    expect(screen.getByText('المسار:/shortcuts/pointOfSale')).toBeInTheDocument()
  })

  it('Esc يغلق المساعدة ويرجع التركيز لزر الفتح', async () => {
    const user = userEvent.setup()
    renderLayer()
    const startButton = screen.getByRole('button', { name: 'زر البداية' })
    startButton.focus()
    expect(startButton).toHaveFocus()
    await user.keyboard('{F12}')
    expect(await screen.findByText('اختصارات لوحة المفاتيح')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(startButton).toHaveFocus())
  })

  it('F9 بلا مستند تنبيه صادق لا حفظ مدعى', async () => {
    const user = userEvent.setup()
    renderLayer()
    await user.keyboard('{F9}')
    expect(
      await screen.findByText('لا مستند مفتوحًا للحفظ أو الطباعة بعد'),
    ).toBeInTheDocument()
    expect(screen.getByText('المسار:/')).toBeInTheDocument()
  })
})
