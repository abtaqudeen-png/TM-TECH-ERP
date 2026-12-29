// جريد قابل للتحرير مشترك لكل شاشات الإدخال في النظام
// النمط: صف تحت صف وخلايا متجاورة بحدود خفيفة مشتركة كجداول الأنظمة
// المحاسبية، لا خانات منفصلة متباعدة؛ بهوية النظام الحالية وبشكل أحدث.
//
// كيف يُستخدم في أي شاشة:
//   <AppEditableGrid
//     rows={lines}
//     rowKey={(line) => line.id}
//     columns={[{ id: 'account', title: 'الحساب', width: 220,
//                 render: (line) => <AppSelect ... /> }, ...]}
//     onAddRow={addLine}
//     actions={(line, index) => <أزرار حذف وترتيب />}
//     footer={<tr>...</tr>}
//   />
// سلوك الكيبورد مدمج: Tab ينتقل من خلية لخلية، وفي آخر خلية قابلة
// للتحرير بالسطر ينتقل لبداية السطر التالي أو يضيف سطرًا جديدًا عبر
// onAddRow إن كان الحالي آخر سطر. وEnter في أي خلية ينزل للخلية تحتها
// في نفس العمود، وفي آخر سطر يضيف سطرًا جديدًا وينتقل إليه. الأسطر الفارغة مسؤولية
// الشاشة المستدعية في الحفظ والتحقق.
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

import './AppEditableGrid.css'

export interface AppEditableGridColumn<Row> {
  id: string
  title: ReactNode
  width?: number
  /** محاذاة محتوى الخلية؛ الأرقام عادة في النهاية */
  align?: 'start' | 'center' | 'end'
  render: (row: Row, rowIndex: number) => ReactNode
}

interface Props<Row> {
  rows: Row[]
  rowKey: (row: Row) => string
  columns: AppEditableGridColumn<Row>[]
  /** يُستدعى عند Enter في آخر سطر أو Tab في آخر خانة لإضافة سطر جديد */
  onAddRow?: () => void
  /** أزرار إجراءات لكل سطر في عمود أخير ثابت */
  actions?: (row: Row, rowIndex: number) => ReactNode
  actionsTitle?: ReactNode
  /** صف أو صفوف تذييل، مثل الإجماليات */
  footer?: ReactNode
  readOnly?: boolean
  ariaLabel?: string
  className?: string
}

const FOCUSABLE =
  'input:not([disabled]), textarea:not([disabled]), .ant-select-selector'

function AppEditableGrid<Row>({
  rows,
  rowKey,
  columns,
  onAddRow,
  actions,
  actionsTitle,
  footer,
  readOnly = false,
  ariaLabel,
  className,
}: Props<Row>) {
  const totalWidth =
    44 +
    columns.reduce((sum, c) => sum + (c.width ?? 160), 0) +
    (actions ? 140 : 0)
  const wrapRef = useRef<HTMLDivElement>(null)
  // خلية مطلوب تركيزها بعد إضافة سطر جديد وإعادة العرض
  const pendingFocus = useRef<{ row: number; col: number } | null>(null)

  const focusCell = (row: number, col: number) => {
    const cell = wrapRef.current?.querySelector<HTMLElement>(
      `[data-grid-row="${row}"][data-grid-col="${col}"]`,
    )
    const target = cell?.querySelector<HTMLElement>(FOCUSABLE)
    target?.focus()
    if (target instanceof HTMLInputElement) target.select()
  }

  useEffect(() => {
    if (pendingFocus.current && pendingFocus.current.row < rows.length) {
      focusCell(pendingFocus.current.row, pendingFocus.current.col)
      pendingFocus.current = null
    }
  }, [rows.length])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (readOnly || !onAddRow) return
    if (event.key !== 'Enter' && event.key !== 'Tab') return
    if (event.shiftKey) return
    const target = event.target as HTMLElement
    if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON') return
    // قائمة اختيار مفتوحة: Enter وTab يخصانها لا الجريد
    if (target.closest('.ant-select-open')) return
    const cell = target.closest<HTMLElement>('[data-grid-row]')
    if (!cell) return
    const row = Number(cell.dataset.gridRow)
    const col = Number(cell.dataset.gridCol)
    const lastRow = row === rows.length - 1
    // آخر خلية قابلة للتحرير فعليًا، فقد يكون آخر عمود ظاهر محسوبًا
    // كالإجمالي أو مخفيًا بالتخصيص؛ وبداية السطر أول خلية قابلة للتحرير
    const editableCols = columns
      .map((_, index) => index)
      .filter((index) =>
        wrapRef.current?.querySelector(
          `[data-grid-row="${row}"][data-grid-col="${index}"] ${FOCUSABLE}`,
        ),
      )
    const firstEditableCol = editableCols[0] ?? 0
    const lastEditableCol = editableCols[editableCols.length - 1]

    if (event.key === 'Enter') {
      event.preventDefault()
      if (!lastRow) {
        // النزول للخلية تحتها في نفس العمود
        focusCell(row + 1, col)
      } else {
        // آخر سطر: فتح سجل جديد برقم تالٍ والانتقال إليه بنفس العمود
        pendingFocus.current = { row: row + 1, col }
        onAddRow()
      }
    } else if (event.key === 'Tab' && col === lastEditableCol) {
      // Tab في آخر خلية بالسطر: بداية السطر التالي، وإن كان الحالي
      // آخر سطر فُتح سطر جديد وانتقل التركيز لأول خلية قابلة للتحرير فيه
      event.preventDefault()
      if (!lastRow) {
        focusCell(row + 1, firstEditableCol)
      } else {
        pendingFocus.current = { row: row + 1, col: firstEditableCol }
        onAddRow()
      }
    }
    // Tab العادي بين الخانات يبقى بسلوك المتصفح الطبيعي
  }

  return (
    <div
      ref={wrapRef}
      className={`app-editable-grid-wrap ${className ?? ''}`}
      onKeyDown={onKeyDown}
    >
      <table className="app-editable-grid" aria-label={ariaLabel}>
        {/* العروض نسب من مجموعها حتى يلائم الجريد حاويته دون قص */}
        <colgroup>
          <col style={{ width: `${(44 / totalWidth) * 100}%` }} />
          {columns.map((column) => (
            <col
              key={column.id}
              style={{ width: `${((column.width ?? 160) / totalWidth) * 100}%` }}
            />
          ))}
          {actions && <col style={{ width: `${(140 / totalWidth) * 100}%` }} />}
        </colgroup>
        <thead>
          <tr>
            <th className="app-editable-grid-index">#</th>
            {columns.map((column) => (
              <th key={column.id}>
                {column.title}
              </th>
            ))}
            {actions && (
              <th className="app-editable-grid-actions">{actionsTitle}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowKey(row)}>
              <td className="app-editable-grid-index">{rowIndex + 1}</td>
              {columns.map((column, colIndex) => (
                <td
                  key={column.id}
                  data-grid-row={rowIndex}
                  data-grid-col={colIndex}
                  className={
                    column.align === 'end'
                      ? 'app-editable-grid-end'
                      : column.align === 'center'
                        ? 'app-editable-grid-center'
                        : undefined
                  }
                >
                  {column.render(row, rowIndex)}
                </td>
              ))}
              {actions && (
                <td className="app-editable-grid-actions">
                  {actions(row, rowIndex)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  )
}

export default AppEditableGrid
