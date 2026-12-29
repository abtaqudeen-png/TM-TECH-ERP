// قصة الجريد القابل للتحرير: صف تحت صف وEnter ينزل بنفس العمود
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import AppEditableGrid from './AppEditableGrid'
import AppInput from '../forms/AppInput'

interface DemoRow {
  id: number
  account: string
  debit: string
}

const meta: Meta<typeof AppEditableGrid<DemoRow>> = {
  title: 'Data Display/AppEditableGrid',
  component: AppEditableGrid,
}

export default meta
type Story = StoryObj<typeof AppEditableGrid<DemoRow>>

function Demo() {
    const [rows, setRows] = useState<DemoRow[]>([
      { id: 1, account: '', debit: '' },
      { id: 2, account: '', debit: '' },
    ])
    const patch = (id: number, partial: Partial<DemoRow>) =>
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...partial } : r)))
    return (
      <AppEditableGrid
        rows={rows}
        rowKey={(row) => String(row.id)}
        onAddRow={() =>
          setRows((prev) => [...prev, { id: prev.length + 1, account: '', debit: '' }])
        }
        columns={[
          {
            id: 'account',
            title: 'الحساب',
            width: 240,
            render: (row) => (
              <AppInput
                value={row.account}
                onChange={(e) => patch(row.id, { account: e.target.value })}
              />
            ),
          },
          {
            id: 'debit',
            title: 'المدين',
            width: 140,
            align: 'end',
            render: (row) => (
              <AppInput
                value={row.debit}
                onChange={(e) => patch(row.id, { debit: e.target.value })}
              />
            ),
          },
        ]}
      />
    )
}

export const Default: Story = {
  render: () => <Demo />,
}
