// اختبارات شاشة الدخول LOGIN-001: نجاح وخطأ وتحقق وإظهار ولغة واتجاه
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { changeLanguage } from '../../src/i18n'
import { logout } from '../../src/app/auth'
import LoginPage from '../../src/app/pages/LoginPage'

function renderLogin() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  logout()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

afterEach(async () => {
  logout()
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

  it('تتحقق من الحقول الفارغة', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.click(screen.getByRole('button', { name: /تسجيل الدخول/ }))
    expect(await screen.findByText('أدخل اسم المستخدم أو البريد الإلكتروني')).toBeInTheDocument()
    expect(await screen.findByText('أدخل كلمة المرور')).toBeInTheDocument()
  })

  it('ترفض بيانات خاطئة برسالة خطأ', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.type(screen.getByLabelText('اسم المستخدم أو البريد الإلكتروني'), 'admin')
    await user.type(screen.getByLabelText('كلمة المرور'), 'wrong')
    await user.click(screen.getByRole('button', { name: /تسجيل الدخول/ }))
    expect(
      await screen.findByText(/بيانات الدخول غير صحيحة/, {}, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('تنجح بالحساب التجريبي وتحفظ الجلسة عند تذكرني', async () => {
    const user = userEvent.setup()
    renderLogin()
    await user.type(screen.getByLabelText('اسم المستخدم أو البريد الإلكتروني'), 'admin')
    await user.type(screen.getByLabelText('كلمة المرور'), 'admin123')
    await user.click(screen.getByLabelText('تذكرني'))
    await user.click(screen.getByRole('button', { name: /تسجيل الدخول/ }))
    await waitFor(
      () => expect(window.localStorage.getItem('tm-tech-erp-session')).toBe('admin'),
      { timeout: 3000 },
    )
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
