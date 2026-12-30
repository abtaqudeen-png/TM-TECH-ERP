// محرر القيد: البيانات الرئيسية أعلى الشاشة وجدول حركات مرن الأعمدة
import { useState } from 'react'
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  PaperClipOutlined,
  PlusOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { Checkbox, Dropdown, InputNumber, Segmented, Space, Tag, Upload } from 'antd'
import { useTranslation } from 'react-i18next'

import AppAlert from '../../../components/feedback/AppAlert'
import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'
import AppEditableGrid from '../../../components/data-display/AppEditableGrid'
import AppInput from '../../../components/forms/AppInput'
import AppModal from '../../../components/feedback/AppModal'
import AppSelect from '../../../components/forms/AppSelect'
import { formatNumber } from '../../../i18n/format'
import {
  branches,
  chartAccounts,
  costCenters,
  journalParties,
  paymentMethods,
  projects,
} from './journal.mock'
import { columnDef } from './journal.columns'
import type { ColumnPreference, JournalColumnId } from './journal.columns'
import {
  emptyLine,
  emptyLines,
  entryTotals,
  MIN_EDITOR_LINES,
  movementOutsidePeriod,
  periodForDate,
} from './journal.service'
import { displayText, fileTitle } from './journal.helpers'
import type { ValidationError } from './journal.service'
import type {
  JournalEntry,
  JournalEntryType,
  JournalFile,
  JournalLine,
  JournalPermissions,
} from './journal.types'


interface Props {
  entry: JournalEntry
  files: JournalFile[]
  permissions: JournalPermissions
  columns: ColumnPreference[]
  onColumnsChange: (columns: ColumnPreference[]) => void
  errors: ValidationError[]
  onChange: (entry: JournalEntry) => void
  onBack: () => void
  onSaveDraft: () => void
  onPost: () => void
  onCancelEntry: () => void
  onCopy: () => void
  onReverse: () => void
  onCorrective: () => void
  onPrint: () => void
}

const entryTypes: JournalEntryType[] = ['daily', 'opening', 'adjustment', 'reversal']

function EntryEditor(props: Props) {
  const { t } = useTranslation()
  const { entry, files, permissions, columns } = props
  const [customizerOpen, setCustomizerOpen] = useState(false)
  const readOnly = entry.status !== 'draft'
  const totals = entryTotals(entry)
  const period = periodForDate(entry.date)
  const visibleColumns = columns.filter((c) => c.visible)

  const patch = (partial: Partial<JournalEntry>) =>
    props.onChange({ ...entry, ...partial })
  const patchLine = (id: string, partial: Partial<JournalLine>) =>
    patch({
      lines: entry.lines.map((l) => (l.id === id ? { ...l, ...partial } : l)),
    })

  const addLine = () => patch({ lines: [...entry.lines, emptyLine()] })
  const removeLine = (id: string) => {
    const remaining = entry.lines.filter((l) => l.id !== id)
    // المحرر لا ينقص عن سطرين؛ إفراغ الكل يعيدهما فارغين
    patch({
      lines:
        remaining.length >= MIN_EDITOR_LINES
          ? remaining
          : [...remaining, ...emptyLines(MIN_EDITOR_LINES - remaining.length)],
    })
  }
  const moveLine = (index: number, delta: number) => {
    const lines = [...entry.lines]
    const target = index + delta
    if (target < 0 || target >= lines.length) return
    ;[lines[index], lines[target]] = [lines[target], lines[index]]
    patch({ lines })
  }

  const partyOptions = (type: string) =>
    journalParties
      .filter((p) => p.type === type)
      .map((p) => ({ value: p.id, label: t(p.nameKey) }))
  const namedOptions = (items: { id: string; nameKey: string }[]) =>
    items.map((item) => ({ value: item.id, label: t(item.nameKey) }))

  const renderCell = (line: JournalLine, columnId: JournalColumnId) => {
    const disabled = readOnly
    switch (columnId) {
      case 'account':
        return (
          <AppSelect
            aria-label={t('journal.columns.account')}
            placeholder={t('journal.selectAccount')}
            value={line.accountId}
            disabled={disabled}
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
            options={chartAccounts.map((a) => ({
              value: a.id,
              label: `${a.code} — ${t(a.nameKey)}`,
              // الحسابات الأب للتجميع ولا يُرحَّل إليها
              disabled: !a.postable,
            }))}
            onChange={(value) => patchLine(line.id, { accountId: value })}
          />
        )
      case 'description':
        return (
          <AppInput
            aria-label={t('journal.columns.description')}
            value={displayText(t, line.description)}
            disabled={disabled}
            onChange={(e) => patchLine(line.id, { description: e.target.value })}
          />
        )
      case 'debit':
      case 'credit':
        return (
          <InputNumber
            aria-label={t(`journal.columns.${columnId}`)}
            value={line[columnId] || null}
            disabled={disabled}
            min={0}
            style={{ width: '100%' }}
            onChange={(value) =>
              patchLine(line.id, { [columnId]: Number(value) || 0 })
            }
          />
        )
      case 'customer':
      case 'supplier':
      case 'representative': {
        const field = `${columnId}Id` as 'customerId' | 'supplierId' | 'representativeId'
        return (
          <AppSelect
            aria-label={t(`journal.columns.${columnId}`)}
            placeholder={t('journal.optional')}
            value={line[field]}
            disabled={disabled}
            style={{ width: '100%' }}
            options={partyOptions(columnId)}
            onChange={(value) => patchLine(line.id, { [field]: value })}
          />
        )
      }
      case 'parties':
        return (
          <AppSelect
            aria-label={t('journal.columns.parties')}
            placeholder={t('journal.optional')}
            mode="multiple"
            value={line.partyIds}
            disabled={disabled}
            style={{ width: '100%' }}
            options={journalParties.map((p) => ({ value: p.id, label: t(p.nameKey) }))}
            onChange={(value) => patchLine(line.id, { partyIds: value as string[] })}
          />
        )
      case 'branch':
      case 'costCenter':
      case 'project':
      case 'paymentMethod': {
        const items =
          columnId === 'branch'
            ? branches
            : columnId === 'costCenter'
              ? costCenters
              : columnId === 'project'
                ? projects
                : paymentMethods
        const field = `${columnId}Id` as 'branchId' | 'costCenterId' | 'projectId'
        const value = columnId === 'paymentMethod' ? line.paymentMethod : line[field]
        return (
          <AppSelect
            aria-label={t(`journal.columns.${columnId}`)}
            placeholder={t('journal.optional')}
            value={value}
            disabled={disabled}
            style={{ width: '100%' }}
            options={namedOptions(items)}
            onChange={(v) =>
              patchLine(
                line.id,
                columnId === 'paymentMethod' ? { paymentMethod: v } : { [field]: v },
              )
            }
          />
        )
      }
      case 'invoiceNo':
      case 'reference':
      case 'notes':
        return (
          <AppInput
            aria-label={t(`journal.columns.${columnId}`)}
            value={line[columnId]}
            disabled={disabled}
            onChange={(e) => patchLine(line.id, { [columnId]: e.target.value })}
          />
        )
    }
  }

  const statusColor =
    entry.status === 'posted' ? 'green' : entry.status === 'cancelled' ? 'red' : 'gold'

  return (
    <div className="journal-editor">
      <Space wrap className="journal-editor-bar">
        <AppButton onClick={props.onBack}>{t('journal.backToList')}</AppButton>
        {/* نوع القيد أعلى الشاشة وليس داخل السجل، والافتراضي يومي */}
        <Segmented
          aria-label={t('journal.type')}
          value={entry.type}
          disabled={readOnly}
          options={entryTypes.map((type) => ({
            value: type,
            label: t(`journal.types.${type}`),
          }))}
          onChange={(value) => patch({ type: value as JournalEntryType })}
        />
        <Tag color={statusColor}>{t(`journal.statuses.${entry.status}`)}</Tag>
        <Tag color={totals.balanced ? 'green' : 'red'}>
          {totals.balanced ? t('journal.balanced') : t('journal.unbalanced')}
        </Tag>
        {entry.reversalOf && <Tag>{t('journal.reversalOf')}</Tag>}
        {entry.correctedFrom && <Tag>{t('journal.correctedFrom')}</Tag>}
      </Space>

      {entry.status === 'posted' && (
        <AppAlert type="warning" message={t('journal.postedReadOnly')} />
      )}
      {entry.status === 'cancelled' && (
        <AppAlert type="error" message={t('journal.cancelledReadOnly')} />
      )}
      {(() => {
        const file = files.find((f) => f.id === entry.fileId)
        return file && movementOutsidePeriod(file, entry.date) ? (
          <AppAlert
            type="warning"
            message={`${t('journal.outsidePeriod')}: ${file.periodFrom} ← ${file.periodTo}`}
          />
        ) : null
      })()}
      {props.errors.length > 0 && (
        <AppAlert
          type="error"
          message={t('journal.validationTitle')}
          description={
            <ul className="journal-errors">
              {props.errors.map((error) => (
                <li key={error}>{t(error)}</li>
              ))}
            </ul>
          }
        />
      )}

      <AppCard>
        <div className="journal-header-grid">
          <label>
            {t('journal.number')}
            <AppInput
              value={entry.number}
              disabled={readOnly || !permissions.editNumber}
              onChange={(e) => patch({ number: e.target.value })}
            />
          </label>
          <label>
            {t('journal.date')}
            <AppInput
              type="date"
              value={entry.date}
              disabled={readOnly}
              onChange={(e) => patch({ date: e.target.value })}
            />
          </label>
          <label>
            {t('journal.optionalFile')}
            <AppSelect
              aria-label={t('journal.optionalFile')}
              value={entry.fileId}
              disabled={readOnly}
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={t('journal.optional')}
              style={{ width: '100%' }}
              options={files.map((f) => ({
                value: f.id,
                label: `${f.code} — ${fileTitle(t, f)}`,
              }))}
              onChange={(value) =>
                patch({ fileId: value as string | undefined })
              }
            />
          </label>
          <label>
            {t('journal.fiscalPeriod')}
            <AppInput
              value={
                period
                  ? `${period.label} (${t(period.closed ? 'journal.periodClosed' : 'journal.periodOpen')})`
                  : '—'
              }
              disabled
            />
          </label>
          <label className="journal-span-2">
            {t('journal.description')}
            <AppInput
              value={displayText(t, entry.description)}
              disabled={readOnly}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </label>
          <label>
            {t('journal.reference')}
            <AppInput
              value={entry.reference}
              disabled={readOnly}
              onChange={(e) => patch({ reference: e.target.value })}
            />
          </label>
          <label>
            {t('journal.currency')}
            <Space.Compact style={{ width: '100%' }}>
              <AppSelect
                value={entry.currency}
                disabled
                style={{ width: '55%' }}
                options={[{ value: 'SAR', label: 'SAR' }]}
              />
              <InputNumber
                aria-label={t('journal.exchangeRate')}
                value={entry.exchangeRate}
                disabled
                style={{ width: '45%' }}
              />
            </Space.Compact>
          </label>
          <div>
            <span className="journal-field-label">{t('journal.attachments')}</span>
            <Space wrap>
              {entry.attachments.map((name) => (
                <Tag
                  key={name}
                  closable={!readOnly}
                  onClose={() =>
                    patch({
                      attachments: entry.attachments.filter((a) => a !== name),
                    })
                  }
                >
                  <PaperClipOutlined /> {name}
                </Tag>
              ))}
              {!readOnly && (
                <Upload
                  showUploadList={false}
                  beforeUpload={(file) => {
                    // المرفقات واجهاتيًا بأسمائها فقط حتى ربط التخزين
                    patch({ attachments: [...entry.attachments, file.name] })
                    return false
                  }}
                >
                  <AppButton size="small">{t('journal.addAttachment')}</AppButton>
                </Upload>
              )}
            </Space>
          </div>
        </div>
      </AppCard>

      <AppCard
        title={t('journal.linesTitle')}
        extra={
          <Space>
            <AppButton
              icon={<SettingOutlined />}
              onClick={() => setCustomizerOpen(true)}
            >
              {t('journal.customizeColumns')}
            </AppButton>
          </Space>
        }
      >
        {/* جريد الحركات المشترك: صف تحت صف، وEnter ينزل بنفس العمود */}
        <AppEditableGrid
          className="journal-grid"
          ariaLabel={t('journal.linesTitle')}
          rows={entry.lines}
          rowKey={(line) => line.id}
          readOnly={readOnly}
          onAddRow={addLine}
          columns={visibleColumns.map((column) => ({
            id: column.id,
            title: t(columnDef(column.id).labelKey),
            width: column.width,
            align:
              column.id === 'debit' || column.id === 'credit'
                ? ('end' as const)
                : undefined,
            render: (line: JournalLine) => renderCell(line, column.id),
          }))}
          actionsTitle={t('journal.actions')}
          actions={(line, index) => (
            <Space size={2}>
              <AppButton
                type="text"
                size="small"
                aria-label={t('journal.moveLineUp')}
                icon={<ArrowUpOutlined />}
                disabled={readOnly || index === 0}
                onClick={() => moveLine(index, -1)}
              />
              <AppButton
                type="text"
                size="small"
                aria-label={t('journal.moveLineDown')}
                icon={<ArrowDownOutlined />}
                disabled={readOnly || index === entry.lines.length - 1}
                onClick={() => moveLine(index, 1)}
              />
              <AppButton
                type="text"
                size="small"
                danger
                aria-label={t('journal.deleteLine')}
                icon={<DeleteOutlined />}
                disabled={readOnly}
                onClick={() => removeLine(line.id)}
              />
            </Space>
          )}
          footer={
            <tr>
              <td />
              {visibleColumns.map((column) => (
                <td key={column.id} className="journal-total-cell">
                  {column.id === 'debit' &&
                    `${t('journal.totalDebit')}: ${formatNumber(totals.debit)}`}
                  {column.id === 'credit' &&
                    `${t('journal.totalCredit')}: ${formatNumber(totals.credit)}`}
                  {column.id === 'description' &&
                    `${t('journal.difference')}: ${formatNumber(totals.difference)}`}
                </td>
              ))}
              <td>
                <Tag color={totals.balanced ? 'green' : 'red'}>
                  {totals.balanced ? t('journal.balanced') : t('journal.unbalanced')}
                </Tag>
              </td>
            </tr>
          }
        />
        {!readOnly && (
          <AppButton icon={<PlusOutlined />} onClick={addLine}>
            {t('journal.addLine')}
          </AppButton>
        )}
      </AppCard>

      <Space wrap className="journal-actions-bar">
        {!readOnly && (
          <>
            <AppButton type="primary" onClick={props.onSaveDraft}>
              {t('journal.saveDraft')}
            </AppButton>
            <AppButton type="primary" ghost onClick={props.onPost}>
              {t('journal.post')}
            </AppButton>
          </>
        )}
        {/* الثانوي في قائمة واحدة: نسخ وعكسي وتصحيحي وطباعة وإلغاء */}
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'copy', label: t('journal.copy'), onClick: props.onCopy },
              ...(entry.status === 'posted'
                ? [
                    {
                      key: 'reverse',
                      label: t('journal.reverse'),
                      onClick: props.onReverse,
                    },
                    {
                      key: 'corrective',
                      label: t('journal.corrective'),
                      onClick: props.onCorrective,
                    },
                  ]
                : []),
              {
                key: 'print',
                label: t('journal.printPreview'),
                onClick: props.onPrint,
              },
              ...(entry.status !== 'cancelled'
                ? [
                    {
                      key: 'cancel',
                      danger: true,
                      label: t('journal.cancelEntry'),
                      onClick: props.onCancelEntry,
                    },
                  ]
                : []),
            ],
          }}
        >
          <AppButton>{t('journal.actions')}</AppButton>
        </Dropdown>
      </Space>

      <AppCard title={t('journal.auditTrail')} size="small">
        <ul className="journal-audit">
          {entry.audit.map((record) => (
            <li key={record.id}>
              <Tag>{t(`journal.audit.${record.action}`)}</Tag>
              <span>{t(record.userKey)}</span>
              <span dir="ltr">{record.at.replace('T', ' ').slice(0, 16)}</span>
            </li>
          ))}
        </ul>
      </AppCard>

      <AppModal
        title={t('journal.customizeColumns')}
        open={customizerOpen}
        onCancel={() => setCustomizerOpen(false)}
        footer={
          <Space>
            <AppButton
              onClick={() => {
                props.onColumnsChange(
                  columns.map((c) => ({
                    ...c,
                    visible: columnDef(c.id).defaultVisible,
                    width: columnDef(c.id).defaultWidth,
                  })),
                )
              }}
            >
              {t('journal.resetColumns')}
            </AppButton>
            <AppButton type="primary" onClick={() => setCustomizerOpen(false)}>
              {t('common.confirm')}
            </AppButton>
          </Space>
        }
      >
        <div className="journal-customizer">
          {columns.map((column, index) => {
            const def = columnDef(column.id)
            const move = (delta: number) => {
              const next = [...columns]
              const target = index + delta
              if (target < 0 || target >= next.length) return
              ;[next[index], next[target]] = [next[target], next[index]]
              props.onColumnsChange(next)
            }
            return (
              <div key={column.id} className="journal-customizer-row">
                <Checkbox
                  checked={column.visible}
                  disabled={def.fixed}
                  onChange={(e) =>
                    props.onColumnsChange(
                      columns.map((c) =>
                        c.id === column.id ? { ...c, visible: e.target.checked } : c,
                      ),
                    )
                  }
                >
                  {t(def.labelKey)}
                  {def.fixed && <Tag>{t('journal.fixedColumn')}</Tag>}
                </Checkbox>
                <Space size={2}>
                  <InputNumber
                    aria-label={`${t('journal.columnWidth')} ${t(def.labelKey)}`}
                    value={column.width}
                    min={90}
                    max={420}
                    style={{ width: 84 }}
                    onChange={(value) =>
                      props.onColumnsChange(
                        columns.map((c) =>
                          c.id === column.id
                            ? { ...c, width: Number(value) || def.defaultWidth }
                            : c,
                        ),
                      )
                    }
                  />
                  <AppButton
                    type="text"
                    size="small"
                    aria-label={t('journal.moveLineUp')}
                    icon={<ArrowUpOutlined />}
                    disabled={index === 0}
                    onClick={() => move(-1)}
                  />
                  <AppButton
                    type="text"
                    size="small"
                    aria-label={t('journal.moveLineDown')}
                    icon={<ArrowDownOutlined />}
                    disabled={index === columns.length - 1}
                    onClick={() => move(1)}
                  />
                </Space>
              </div>
            )
          })}
        </div>
      </AppModal>
    </div>
  )
}

export default EntryEditor
