// أدوات الاختبار
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

// المكونات المشتركة
import AppEmpty from '../../src/components/data-display/AppEmpty'
import AppButton from '../../src/components/ui/AppButton'

describe('AppEmpty', () => {
  // التأكد من رسالة الفراغ الافتراضية بالعربية
  it('يعرض رسالة الفراغ الافتراضية', () => {
    render(<AppEmpty />)

    expect(screen.getByText('لا توجد بيانات')).toBeInTheDocument()
  })

  // التأكد من تخصيص الوصف وتمرير إجراء بداخلها
  it('يعرض وصفًا مخصصًا وزر إجراء', () => {
    render(
      <AppEmpty description="لا توجد سجلات بعد">
        <AppButton type="primary">إنشاء سجل</AppButton>
      </AppEmpty>,
    )

    expect(screen.getByText('لا توجد سجلات بعد')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'إنشاء سجل' }),
    ).toBeInTheDocument()
  })
})
