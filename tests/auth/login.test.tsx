// اختبارات شاشة الدخول LOGIN-001: عرض وانتقال مباشر دون قيود وإظهار ولغة واتجاه
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { changeLanguage } from '../../src/i18n'
import LoginPage from '../../src/app/pages/login/LoginPage'

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<div>الشاشة الرئيسية</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

afterEach(async () => {
  await changeLanguage('ar')
})

describe('شاشة تسجيل الدخول', () => {
  it('تعرض الهوية والترحيب والحقول والمبدّل والإصدار بالعربية RTL', () => {
    renderLogin()
    expect(screen.getByText('TM TECH ERP')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'مرحبًا بعودتك' })).toBeInTheDocument()
    expect(screen.getByLabelText('اسم المستخدم')).toBeInTheDocument()
    expect(screen.getByLabelText('كلمة المرور')).toBeInTheDocument()
    expect(screen.getByText('السنة المالية')).toBeInTheDocument()
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(screen.getByText('تذكرني')).toBeInTheDocument()
    expect(screen.getByText('نسيت كلمة المرور؟')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'اختيار اللغة' })).toBeInTheDocument()
    expect(screen.getByText(/0\.1\.0/)).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('تنتقل إلى الرئيسية مباشرة عند الضغط بحقول فارغة دون أي قيود', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.click(screen.getByRole('button', { name: /تسجيل الدخول/ }))
    expect(await screen.findByText('الشاشة الرئيسية')).toBeInTheDocument()
  })

  it('تنتقل إلى الرئيسية بأي إدخال دون رفض', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.type(screen.getByLabelText('اسم المستخدم'), 'أي اسم')
    await user.type(screen.getByLabelText('كلمة المرور'), 'أي كلمة')
    await user.click(screen.getByLabelText('تذكرني'))
    await user.click(screen.getByRole('button', { name: /تسجيل الدخول/ }))
    expect(await screen.findByText('الشاشة الرئيسية')).toBeInTheDocument()
  })

  it('تظهر كلمة المرور وتخفيها', async () => {
    const user = userEvent.setup()
    renderLogin()
    const password = screen.getByLabelText('كلمة المرور')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(screen.getByLabelText('إظهار كلمة المرور'))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByLabelText('إخفاء كلمة المرور'))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('تعمل بالإنجليزية LTR', async () => {
    await changeLanguage('en')
    renderLogin()
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('تختار أحدث سنة مالية افتراضيًا ويمكن تغييرها', async () => {
    const user = userEvent.setup()
    renderLogin()
    const fiscalYear = screen.getByRole('combobox', { name: 'السنة المالية' })
    expect(screen.getByText('2026')).toBeInTheDocument()
    await user.click(fiscalYear.closest('.ant-select-selector') ?? fiscalYear)
    const option = (await screen.findAllByText('2025')).map((el) => el.closest('.ant-select-item-option')).find(Boolean)
    if (option) await user.click(option)
    expect((await screen.findAllByText('2025')).length).toBeGreaterThan(1)
  })

  it('تحفظ اسم المستخدم وحده مع تذكّرني وتسترجعه، ولا تحفظ كلمة المرور مطلقًا', async () => {
    const user = userEvent.setup()
    const first = renderLogin()
    await user.type(screen.getByLabelText('اسم المستخدم'), 'taqi')
    await user.type(screen.getByLabelText('كلمة المرور'), 'secret-pass')
    await user.click(screen.getByLabelText('تذكرني'))
    await user.click(screen.getByRole('button', { name: /تسجيل الدخول/ }))
    expect(await screen.findByText('الشاشة الرئيسية')).toBeInTheDocument()
    const stored = Object.values(window.localStorage)
    expect(stored).toContain('taqi')
    expect(stored.join(' ')).not.toContain('secret-pass')
    expect(Object.values(window.sessionStorage).join(' ')).not.toContain('secret-pass')
    first.unmount()
    renderLogin()
    expect(screen.getByLabelText('اسم المستخدم')).toHaveValue('taqi')
    expect(screen.getByLabelText('كلمة المرور')).toHaveValue('')
    expect(screen.getByLabelText('تذكرني')).toBeChecked()
  })

  it('إلغاء تفعيل تذكّرني يحذف اسم المستخدم المحفوظ', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem('tm-tech-erp-remembered-username', 'taqi')
    renderLogin()
    expect(screen.getByLabelText('اسم المستخدم')).toHaveValue('taqi')
    await user.click(screen.getByLabelText('تذكرني'))
    expect(window.localStorage.getItem('tm-tech-erp-remembered-username')).toBeNull()
  })
})
