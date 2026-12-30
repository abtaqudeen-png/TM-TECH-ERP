// محرر الفاتورة: رأس بخصائصها وجريد أصناف متصل وإجماليات ومعاينة قيد
// العمل كله بالكيبورد دون زر إضافة سطر: Tab خلية خلية وفي آخر خلية يفتح سطرًا، وEnter ينزل بنفس العمود،
// وEsc يرجع للقائمة، وF9 حفظ مسودة وF10 اعتماد وترحيل.
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { Checkbox, Collapse, Dropdown, InputNumber, Segmented, Space, Tag } from 'antd'
import { useTranslation } from 'react-i18next'

import AppAlert from '../../../components/feedback/AppAlert'
import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'
import AppEditableGrid from '../../../components/data-display/AppEditableGrid'
import AppInput from '../../../components/forms/AppInput'
import AppModal from '../../../components/feedback/AppModal'
import AppSelect from '../../../components/forms/AppSelect'
import AppTable from '../../../components/data-display/AppTable'
import { formatNumber } from '../../../i18n/format'
import {
  branches,
  chartAccounts,
  costCenters,
  journalParties,
} from '../journal-entries/journal.mock'
import { invoicePartyOptions } from '../customers-suppliers/party.bridge'
import { accountLabel, displayText, fileTitle } from '../journal-entries/journal.helpers'
import type { JournalFile } from '../journal-entries/journal.types'
import { invoiceItems, invoiceUnits, invoiceWarehouses } from './invoice.mock'
import { invoiceColumnDef } from './invoice.columns'
import type {
  InvoiceColumnId,
  InvoiceColumnPreference,
} from './invoice.columns'
import {
  MIN_INVOICE_LINES,
  accountingPreview,
  emptyInvoiceLine,
  emptyInvoiceLines,
  invoiceLineAmounts,
  invoiceTotals,
  itemById,
} from './invoice.service'
import type { InvoiceValidationError } from './invoice.service'
import type { Invoice, InvoiceLine, InvoicePaymentType } from './invoice.types'

interface Props {
  invoice: Invoice
  files: JournalFile[]
  columns: InvoiceColumnPreference[]
  onColumnsChange: (columns: InvoiceColumnPreference[]) => void
  errors: InvoiceValidationError[]
  onChange: (invoice: Invoice) => void
  onBack: () => void
  onSaveDraft: () => void
  onPost: () => void
  onCancelInvoice: () => void
  onCopy: () => void
  onPrint: () => void
}

function InvoiceEditor(props: Props) {
  const { t } = useTranslation()
  const { invoice, files, columns } = props
  const [customizerOpen, setCustomizerOpen] = useState(false)
  const customizeButtonRef = useRef<HTMLSpanElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const readOnly = invoice.status !== 'draft'
  const totals = invoiceTotals(invoice)
  const visibleColumns = columns.filter((c) => c.visible)
  const isSales = invoice.kind === 'sales'

  // فتح المحرر يضع التركيز على أول حقل رأس ليعمل المحاسب دون ماوس
  useEffect(() => {
    const target = rootRef.current?.querySelector<HTMLElement>(
      '[data-invoice-autofocus] input, [data-invoice-autofocus] .ant-select-selector',
    )
    target?.focus()
  }, [invoice.id])

  const patch = (partial: Partial<Invoice>) =>
    props.onChange({ ...invoice, ...partial })
  const patchLine = (id: string, partial: Partial<InvoiceLine>) =>
    patch({
      lines: invoice.lines.map((l) => (l.id === id ? { ...l, ...partial } : l)),
    })

  const addLine = () =>
    patch({ lines: [...invoice.lines, emptyInvoiceLine(invoice.defaultTaxPercent)] })
  const removeLine = (id: string) => {
    const remaining = invoice.lines.filter((l) => l.id !== id)
    patch({
      lines:
        remaining.length >= MIN_INVOICE_LINES
          ? remaining
          : [
              ...remaining,
              ...emptyInvoiceLines(
                MIN_INVOICE_LINES - remaining.length,
                invoice.defaultTaxPercent,
              ),
            ],
    })
  }
  const moveLine = (index: number, delta: number) => {
    const lines = [...invoice.lines]
    const target = index + delta
    if (target < 0 || target >= lines.length) return
    ;[lines[index], lines[target]] = [lines[target], lines[index]]
    patch({ lines })
  }

  // العملاء والموردون من صفحتهما، فمن يُضاف هناك يظهر في الفاتورة
  const partyOptions = invoicePartyOptions(
    t,
    isSales ? 'customer' : 'supplier',
  )
  const namedOptions = (items: { id: string; nameKey: string }[]) =>
    items.map((item) => ({ value: item.id, label: t(item.nameKey) }))
  const fileOptions = files.map((f) => ({
    value: f.id,
    label: `${f.code} — ${fileTitle(t, f)}`,
  }))

  const chooseItem = (line: InvoiceLine, itemId?: string) => {
    const item = itemById(itemId)
    patchLine(line.id, {
      itemId,
      unitId: item?.unitId ?? line.unitId,
      barcode: item?.barcode ?? line.barcode,
      unitPrice: item
        ? isSales
          ? item.salePrice
          : item.purchasePrice
        : line.unitPrice,
      accountId:
        line.accountId ??
        (isSales ? (item?.accountId ?? 'salesRevenue') : 'inventory'),
      quantity: line.quantity || 1,
    })
  }

  const numberCell = (
    line: InvoiceLine,
    field: 'quantity' | 'unitPrice' | 'discountPercent' | 'taxPercent',
    labelKey: string,
  ) => (
    <InputNumber
      aria-label={t(labelKey)}
      value={line[field] || null}
      disabled={readOnly}
      min={0}
      style={{ width: '100%' }}
      onChange={(value) => patchLine(line.id, { [field]: Number(value) || 0 })}
    />
  )

  const renderCell = (line: InvoiceLine, columnId: InvoiceColumnId) => {
    switch (columnId) {
      case 'account':
        return (
          <AppSelect
            aria-label={t('journal.columns.account')}
            placeholder={t('journal.selectAccount')}
            value={line.accountId}
            disabled={readOnly}
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
            options={chartAccounts.map((a) => ({
              value: a.id,
              label: `${a.code} — ${t(a.nameKey)}`,
              disabled: !a.postable,
            }))}
            onChange={(value) => patchLine(line.id, { accountId: value })}
          />
        )
      case 'item':
        return (
          <AppSelect
            aria-label={t('invoices.columns.item')}
            placeholder={t('invoices.selectItem')}
            value={line.itemId}
            disabled={readOnly}
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
            options={invoiceItems.map((item) => ({
              value: item.id,
              label: `${item.code} — ${t(item.nameKey)}`,
            }))}
            onChange={(value) => chooseItem(line, value)}
          />
        )
      case 'unit':
        return (
          <AppSelect
            aria-label={t('invoices.columns.unit')}
            placeholder={t('journal.optional')}
            value={line.unitId}
            disabled={readOnly}
            style={{ width: '100%' }}
            options={namedOptions(invoiceUnits)}
            onChange={(value) => patchLine(line.id, { unitId: value })}
          />
        )
      case 'quantity':
        return numberCell(line, 'quantity', 'invoices.columns.quantity')
      case 'warehouse':
        return (
          <AppSelect
            aria-label={t('invoices.columns.warehouse')}
            placeholder={t('journal.optional')}
            value={line.warehouseId}
            disabled={readOnly}
            style={{ width: '100%' }}
            options={namedOptions(invoiceWarehouses)}
            onChange={(value) => patchLine(line.id, { warehouseId: value })}
          />
        )
      case 'unitPrice':
        return numberCell(line, 'unitPrice', 'invoices.columns.unitPrice')
      case 'discount':
        return numberCell(line, 'discountPercent', 'invoices.columns.discountPercent')
      case 'tax':
        return numberCell(line, 'taxPercent', 'invoices.columns.taxPercent')
      case 'total':
        return (
          <span className="invoice-line-total">
            {formatNumber(invoiceLineAmounts(line).total)}
          </span>
        )
      case 'file':
        // عمود ملف القيد داخل الجريد: ربط السطر بملف معين اختياريًا،
        // وملف السطر يعتمد لحركته إن اختلف عن ملف رأس الفاتورة
        return (
          <AppSelect
            aria-label={t('journal.file')}
            placeholder={t('journal.optional')}
            value={line.fileId}
            disabled={readOnly}
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
            options={fileOptions}
            onChange={(value) =>
              patchLine(line.id, { fileId: value as string | undefined })
            }
          />
        )
      case 'barcode':
      case 'serial':
      case 'notes': {
        const field =
          columnId === 'barcode' ? 'barcode' : columnId === 'serial' ? 'serialNo' : 'notes'
        return (
          <AppInput
            aria-label={t(invoiceColumnDef(columnId).labelKey)}
            value={line[field]}
            disabled={readOnly}
            onChange={(e) => patchLine(line.id, { [field]: e.target.value })}
          />
        )
      }
      case 'expiry':
        return (
          <AppInput
            type="date"
            aria-label={t('invoices.columns.expiry')}
            value={line.expiryDate}
            disabled={readOnly}
            onChange={(e) => patchLine(line.id, { expiryDate: e.target.value })}
          />
        )
      case 'costCenter':
        return (
          <AppSelect
            aria-label={t('journal.columns.costCenter')}
            placeholder={t('journal.optional')}
            value={line.costCenterId}
            disabled={readOnly}
            style={{ width: '100%' }}
            options={namedOptions(costCenters)}
            onChange={(value) => patchLine(line.id, { costCenterId: value })}
          />
        )
      case 'representative':
        return (
          <AppSelect
            aria-label={t('journal.columns.representative')}
            placeholder={t('journal.optional')}
            value={line.representativeId}
            disabled={readOnly}
            style={{ width: '100%' }}
            options={journalParties
              .filter((p) => p.type === 'representative')
              .map((p) => ({ value: p.id, label: t(p.nameKey) }))}
            onChange={(value) => patchLine(line.id, { representativeId: value })}
          />
        )
    }
  }

  const statusColor =
    invoice.status === 'posted' ? 'green' : invoice.status === 'cancelled' ? 'red' : 'gold'

  // Esc يرجع للقائمة، إلا إن كانت نافذة أو قائمة منسدلة مفتوحة فتغلق هي أولًا
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape') return
    const target = event.target as HTMLElement
    if (
      customizerOpen ||
      target.closest('.ant-select-open, .ant-dropdown-open, .ant-modal-wrap')
    ) {
      return
    }
    event.preventDefault()
    props.onBack()
  }

  const applyDefaultTax = (value: number) => {
    patch({
      defaultTaxPercent: value,
      lines: invoice.lines.map((line) => ({ ...line, taxPercent: value })),
    })
  }

  return (
    <div className="invoice-editor" ref={rootRef} onKeyDown={onKeyDown}>
      <Space wrap className="invoice-editor-bar">
        <AppButton onClick={props.onBack}>{t('journal.backToList')}</AppButton>
        <Tag color={statusColor}>{t(`journal.statuses.${invoice.status}`)}</Tag>
      </Space>

      {invoice.status === 'posted' && (
        <AppAlert type="warning" message={t('invoices.postedReadOnly')} />
      )}
      {invoice.status === 'cancelled' && (
        <AppAlert type="error" message={t('invoices.cancelledReadOnly')} />
      )}
      {props.errors.length > 0 && (
        <AppAlert
          type="error"
          message={t('journal.validationTitle')}
          description={
            <ul className="invoice-errors">
              {props.errors.map((error) => (
                <li key={error}>{t(error)}</li>
              ))}
            </ul>
          }
        />
      )}

      <AppCard>
        <div className="invoice-header-grid">
          <label>
            {t('invoices.number')}
            <AppInput
              value={invoice.number}
              disabled={readOnly || isSales}
              onChange={(e) => patch({ number: e.target.value })}
            />
          </label>
          <label>
            {t('invoices.date')}
            <AppInput
              type="date"
              value={invoice.date}
              disabled={readOnly}
              onChange={(e) => patch({ date: e.target.value })}
            />
          </label>
          <label data-invoice-autofocus>
            {t(isSales ? 'invoices.partyCustomer' : 'invoices.partySupplier')}
            <AppSelect
              aria-label={t(isSales ? 'invoices.partyCustomer' : 'invoices.partySupplier')}
              placeholder={t('invoices.selectParty')}
              value={invoice.partyId}
              disabled={readOnly}
              showSearch
              optionFilterProp="label"
              style={{ width: '100%' }}
              options={partyOptions}
              onChange={(value) => patch({ partyId: value })}
            />
          </label>
          <label>
            {t('invoices.paymentType')}
            <Segmented
              aria-label={t('invoices.paymentType')}
              value={invoice.paymentType}
              disabled={readOnly}
              options={[
                { value: 'cash', label: t('invoices.cash') },
                { value: 'credit', label: t('invoices.credit') },
              ]}
              onChange={(value) =>
                patch({ paymentType: value as InvoicePaymentType })
              }
            />
          </label>
          <label>
            {t('invoices.warehouse')}
            <AppSelect
              aria-label={t('invoices.warehouse')}
              value={invoice.warehouseId}
              disabled={readOnly}
              style={{ width: '100%' }}
              options={namedOptions(invoiceWarehouses)}
              onChange={(value) => patch({ warehouseId: value })}
            />
          </label>
          <label>
            {t('journal.optionalFile')}
            <AppSelect
              aria-label={t('journal.optionalFile')}
              value={invoice.fileId}
              disabled={readOnly}
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={t('journal.optional')}
              style={{ width: '100%' }}
              options={fileOptions}
              onChange={(value) =>
                patch({ fileId: value as string | undefined })
              }
            />
          </label>
          <label>
            {t('journal.currency')}
            <AppSelect
              aria-label={t('journal.currency')}
              value={invoice.currency}
              disabled
              style={{ width: '100%' }}
              options={[{ value: 'SAR', label: 'SAR' }]}
            />
          </label>
          <label>
            {t('journal.reference')}
            <AppInput
              value={invoice.reference}
              disabled={readOnly}
              onChange={(e) => patch({ reference: e.target.value })}
            />
          </label>
          <label className="invoice-span-2">
            {t('journal.description')}
            <AppInput
              value={displayText(t, invoice.description)}
              disabled={readOnly}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </label>
        </div>
        {/* الإضافي في قسم قابل للطي حتى لا يزدحم رأس الفاتورة */}
        <Collapse
          ghost
          items={[
            {
              key: 'more',
              label: t('invoices.moreOptions'),
              children: (
                <div className="invoice-header-grid">
                  <label>
                    {t('invoices.dueDate')}
                    <AppInput
                      type="date"
                      value={invoice.dueDate}
                      disabled={readOnly}
                      onChange={(e) => patch({ dueDate: e.target.value })}
                    />
                  </label>
                  <label>
                    {t('journal.columns.branch')}
                    <AppSelect
                      aria-label={t('journal.columns.branch')}
                      value={invoice.branchId}
                      disabled={readOnly}
                      placeholder={t('journal.optional')}
                      style={{ width: '100%' }}
                      options={namedOptions(branches)}
                      onChange={(value) => patch({ branchId: value })}
                    />
                  </label>
                  <label>
                    {t('journal.columns.costCenter')}
                    <AppSelect
                      aria-label={t('journal.columns.costCenter')}
                      value={invoice.costCenterId}
                      disabled={readOnly}
                      placeholder={t('journal.optional')}
                      style={{ width: '100%' }}
                      options={namedOptions(costCenters)}
                      onChange={(value) => patch({ costCenterId: value })}
                    />
                  </label>
                  {isSales && (
                    <label>
                      {t('journal.columns.representative')}
                      <AppSelect
                        aria-label={t('journal.columns.representative')}
                        value={invoice.representativeId}
                        disabled={readOnly}
                        placeholder={t('journal.optional')}
                        style={{ width: '100%' }}
                        options={journalParties
                          .filter((p) => p.type === 'representative')
                          .map((p) => ({ value: p.id, label: t(p.nameKey) }))}
                        onChange={(value) => patch({ representativeId: value })}
                      />
                    </label>
                  )}
                  <label className="invoice-span-2">
                    {t('journal.columns.notes')}
                    <AppInput
                      value={invoice.notes}
                      disabled={readOnly}
                      onChange={(e) => patch({ notes: e.target.value })}
                    />
                  </label>
                </div>
              ),
            },
          ]}
        />
      </AppCard>

      <AppCard
        title={t('invoices.linesTitle')}
        extra={
          <span ref={customizeButtonRef}>
            <AppButton
              icon={<SettingOutlined />}
              onClick={() => setCustomizerOpen(true)}
            >
              {t('journal.customizeColumns')}
            </AppButton>
          </span>
        }
      >
        {/* الجريد المحاسبي المتصل المشترك نفسه: سطران بداية وEnter وTab يفتحان سطرًا */}
        <AppEditableGrid
          className="invoice-grid"
          ariaLabel={t('invoices.linesTitle')}
          rows={invoice.lines}
          rowKey={(line) => line.id}
          readOnly={readOnly}
          onAddRow={addLine}
          columns={visibleColumns.map((column) => ({
            id: column.id,
            title: t(invoiceColumnDef(column.id).labelKey),
            width: column.width,
            align:
              column.id === 'quantity' ||
              column.id === 'unitPrice' ||
              column.id === 'discount' ||
              column.id === 'tax' ||
              column.id === 'total'
                ? ('end' as const)
                : undefined,
            render: (line: InvoiceLine) => renderCell(line, column.id),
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
                disabled={readOnly || index === invoice.lines.length - 1}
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
        />
      </AppCard>

      {isSales ? (
        <AppCard title={t('invoices.totalsTitle')} size="small">
          <dl className="invoice-totals invoice-totals-compact">
            <div><dt>{t('invoices.gross')}</dt><dd>{formatNumber(totals.gross)}</dd></div>
            <div>
              <dt>
                <label htmlFor="invoice-discount">{t('invoices.invoiceDiscount')}</label>
              </dt>
              <dd>
                <InputNumber
                  id="invoice-discount"
                  aria-label={t('invoices.invoiceDiscount')}
                  value={invoice.invoiceDiscount || null}
                  disabled={readOnly}
                  min={0}
                  style={{ width: 110 }}
                  onChange={(value) =>
                    patch({ invoiceDiscount: Number(value) || 0 })
                  }
                />
              </dd>
            </div>
            <div>
              <dt>
                <label htmlFor="invoice-default-tax">{t('invoices.defaultTax')}</label>
              </dt>
              <dd>
                <InputNumber
                  id="invoice-default-tax"
                  aria-label={t('invoices.defaultTax')}
                  value={invoice.defaultTaxPercent}
                  disabled={readOnly}
                  min={0}
                  max={100}
                  style={{ width: 90 }}
                  onChange={(value) => applyDefaultTax(Number(value) || 0)}
                />
              </dd>
            </div>
            <div><dt>{t('invoices.taxTotal')}</dt><dd>{formatNumber(totals.tax)}</dd></div>
            <div className="invoice-net"><dt>{t('invoices.net')}</dt><dd>{formatNumber(totals.net)}</dd></div>
            <div>
              <dt><label htmlFor="invoice-paid">{t('invoices.paid')}</label></dt>
              <dd>
                <InputNumber
                  id="invoice-paid"
                  aria-label={t('invoices.paid')}
                  value={invoice.paidAmount || null}
                  disabled={readOnly}
                  min={0}
                  style={{ width: 110 }}
                  onChange={(value) => patch({ paidAmount: Number(value) || 0 })}
                />
              </dd>
            </div>
            <div><dt>{t('invoices.remaining')}</dt><dd>{formatNumber(totals.remaining)}</dd></div>
          </dl>
        </AppCard>
      ) : (
      <div className="invoice-bottom-grid">
        <AppCard title={t('invoices.totalsTitle')} size="small">
          <dl className="invoice-totals">
            <div><dt>{t('invoices.gross')}</dt><dd>{formatNumber(totals.gross)}</dd></div>
            <div><dt>{t('invoices.lineDiscounts')}</dt><dd>{formatNumber(totals.lineDiscount)}</dd></div>
            <div><dt>{t('invoices.subtotal')}</dt><dd>{formatNumber(totals.subtotal)}</dd></div>
            <div>
              <dt>
                <label htmlFor="invoice-discount">{t('invoices.invoiceDiscount')}</label>
              </dt>
              <dd>
                <InputNumber
                  id="invoice-discount"
                  aria-label={t('invoices.invoiceDiscount')}
                  value={invoice.invoiceDiscount || null}
                  disabled={readOnly}
                  min={0}
                  style={{ width: 140 }}
                  onChange={(value) =>
                    patch({ invoiceDiscount: Number(value) || 0 })
                  }
                />
              </dd>
            </div>
            <div>
              <dt>
                <label htmlFor="invoice-default-tax">{t('invoices.defaultTax')}</label>
              </dt>
              <dd>
                <InputNumber
                  id="invoice-default-tax"
                  aria-label={t('invoices.defaultTax')}
                  value={invoice.defaultTaxPercent}
                  disabled={readOnly}
                  min={0}
                  max={100}
                  style={{ width: 140 }}
                  onChange={(value) => applyDefaultTax(Number(value) || 0)}
                />
              </dd>
            </div>
            <div><dt>{t('invoices.taxTotal')}</dt><dd>{formatNumber(totals.tax)}</dd></div>
            <div className="invoice-net"><dt>{t('invoices.net')}</dt><dd>{formatNumber(totals.net)}</dd></div>
            <div>
              <dt><label htmlFor="invoice-paid">{t('invoices.paid')}</label></dt>
              <dd>
                <InputNumber
                  id="invoice-paid"
                  aria-label={t('invoices.paid')}
                  value={invoice.paidAmount || null}
                  disabled={readOnly}
                  min={0}
                  style={{ width: 140 }}
                  onChange={(value) => patch({ paidAmount: Number(value) || 0 })}
                />
              </dd>
            </div>
            <div><dt>{t('invoices.remaining')}</dt><dd>{formatNumber(totals.remaining)}</dd></div>
          </dl>
        </AppCard>

        <AppCard title={t('invoices.previewTitle')} size="small">
          <AppTable
            size="small"
            pagination={false}
            rowKey="accountId"
            dataSource={accountingPreview(invoice)}
            columns={[
              {
                title: t('journal.columns.account'),
                dataIndex: 'accountId',
                render: (accountId: string) => accountLabel(t, accountId),
              },
              {
                title: t('journal.columns.description'),
                dataIndex: 'descriptionKey',
                render: (key: string) => t(key),
              },
              {
                title: t('journal.totalDebit'),
                dataIndex: 'debit',
                align: 'end' as const,
                render: (value: number) => formatNumber(value),
              },
              {
                title: t('journal.totalCredit'),
                dataIndex: 'credit',
                align: 'end' as const,
                render: (value: number) => formatNumber(value),
              },
            ]}
          />
        </AppCard>
      </div>
      )}

      <Space wrap className="invoice-actions-bar">
        {!readOnly && (
          <>
            <AppButton type="primary" onClick={props.onSaveDraft}>
              {t('journal.saveDraft')} (F9)
            </AppButton>
            <AppButton type="primary" ghost onClick={props.onPost}>
              {t('invoices.post')} (F10)
            </AppButton>
          </>
        )}
        {/* الثانوي في قائمة واحدة: نسخ وطباعة وإلغاء */}
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'copy', label: t('journal.copy'), onClick: props.onCopy },
              {
                key: 'print',
                label: t('journal.printPreview'),
                onClick: props.onPrint,
              },
              ...(invoice.status !== 'cancelled'
                ? [
                    {
                      key: 'cancel',
                      danger: true,
                      label: t('journal.cancelEntry'),
                      onClick: props.onCancelInvoice,
                    },
                  ]
                : []),
            ],
          }}
        >
          <AppButton>{t('journal.actions')}</AppButton>
        </Dropdown>
      </Space>

      <AppModal
        title={t('journal.customizeColumns')}
        open={customizerOpen}
        onCancel={() => setCustomizerOpen(false)}
        afterClose={() => customizeButtonRef.current?.querySelector('button')?.focus()}
        footer={
          <Space>
            <AppButton
              onClick={() =>
                props.onColumnsChange(
                  columns.map((c) => ({
                    ...c,
                    visible: invoiceColumnDef(c.id).defaultVisible,
                    width: invoiceColumnDef(c.id).defaultWidth,
                  })),
                )
              }
            >
              {t('journal.resetColumns')}
            </AppButton>
            <AppButton type="primary" autoFocus onClick={() => setCustomizerOpen(false)}>
              {t('common.confirm')}
            </AppButton>
          </Space>
        }
      >
        <div className="invoice-customizer">
          {columns.map((column, index) => {
            const def = invoiceColumnDef(column.id)
            const move = (delta: number) => {
              const next = [...columns]
              const target = index + delta
              if (target < 0 || target >= next.length) return
              ;[next[index], next[target]] = [next[target], next[index]]
              props.onColumnsChange(next)
            }
            return (
              <div key={column.id} className="invoice-customizer-row">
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
                    min={80}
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

export default InvoiceEditor
