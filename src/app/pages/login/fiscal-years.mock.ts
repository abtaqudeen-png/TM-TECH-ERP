// بيانات تجريبية مؤقتة للسنوات المالية في شاشة الدخول فقط
// تُستبدل لاحقًا ببيانات السنوات المالية القادمة من محمد موسى دون تغيير الشاشة
export interface FiscalYearOption {
  value: number
  label: string
}

export const mockFiscalYears: FiscalYearOption[] = [
  { value: 2026, label: '2026' },
  { value: 2025, label: '2025' },
  { value: 2024, label: '2024' },
]

// أحدث سنة مالية متاحة هي الاختيار الافتراضي
export const latestFiscalYear = Math.max(...mockFiscalYears.map((year) => year.value))
