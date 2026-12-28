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
    expect(screen.getByLabelText('اسم المستخدم أو البريد الإلكتروني')).toBeInTheDocument()
    expect(screen.getByLabelText('كلمة المرور')).toBeInTheDocument()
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
    await user.type(screen.getByLabelText('اسم المستخدم أو البريد الإلكتروني'), 'أي اسم')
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
    expect(screen.getByLabelText('Username or email')).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('ltr')
  })
})
