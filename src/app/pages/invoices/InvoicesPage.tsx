// شاشة فواتير مشتركة للمبيعات والمشتريات: بحث وقائمة أولًا ثم محرر فاتورة
// واجهات تفاعلية فقط ببيانات وهمية وحفظ محلي تجريبي حتى ربط الباك إند.
// العمل كله بالكيبورد دون ماوس: Alt+N فاتورة جديدة، Alt+F تركيز البحث،
// أسهم وEnter في القائمة، F9 حفظ مسودة، F10 اعتماد وترحيل، Esc رجوع.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons'
import { Dropdown, Modal, Space, Tag, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'

import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'
import AppInput from '../../../components/forms/AppInput'
import AppDateRange from '../../../components/forms/AppDateRange'
import AppModal from '../../../components/feedback/AppModal'
import AppSelect from '../../../components/forms/AppSelect'
import AppTable from '../../../components/data-display/AppTable'
import type { AppTableColumns } from '../../../components/data-display/AppTable'
import { favoritesStore } from '../../favorites'
import { currentContext } from '../../modules'
import { formatNumber } from '../../../i18n/format'
import {
  invoicePartyLabel,
  invoicePartyOptions,
} from '../customers-suppliers/party.bridge'
import { PARTIES_DATA_EVENT } from '../customers-suppliers/party.storage'
import { displayText, fileTitle } from '../journal-entries/journal.helpers'
import {
  JOURNAL_DATA_EVENT,
  loadJournalData,
} from '../journal-entries/journal.storage'
import type { JournalFile } from '../journal-entries/journal.types'
import InvoiceEditor from './InvoiceEditor'
import { invoiceItems } from './invoice.mock'
import {
  loadInvoiceColumnPreferences,
  saveInvoiceColumnPreferences,
} from './invoice.columns'
import type { InvoiceColumnPreference } from './invoice.columns'
import { loadInvoices, saveInvoices } from './invoice.storage'
import { syncInvoiceMovements } from './invoice.bridge'
import {
  copyInvoice,
  filledInvoiceLines,
  invoicesToCsv,
  invoiceTotals,
  newInvoice,
  padInvoiceLines,
  searchInvoices,
  stripEmptyInvoiceLines,
  validateInvoice,
} from './invoice.service'
import type { InvoiceValidationError } from './invoice.service'
import type { Invoice, InvoiceKind, InvoiceStatus } from './invoice.types'
import './InvoicesPage.css'

interface Props {
  kind: InvoiceKind
}

function InvoicesPage({ kind }: Props) {
  const { t } = useTranslation()
  const isSales = kind === 'sales'
  const moduleId = isSales ? 'sales' : 'purchases'
  const [searchParams, setSearchParams] = useSearchParams()
  const [initialInvoicesState] = useState<Invoice[]>(loadInvoices)
  const [allInvoices, setAllInvoices] = useState<Invoice[]>(initialInvoicesState)
  const [files, setFiles] = useState<JournalFile[]>(() => loadJournalData().files)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | undefined>()
  const [partyFilter, setPartyFilter] = useState<string | undefined>()
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  // F2 وF3 يصلان برابط ?new=1 فيُفتح محرر فاتورة جديدة مباشرة
  const [editing, setEditing] = useState<Invoice | undefined>(() =>
    searchParams.get('new') === '1'
      ? newInvoice(initialInvoicesState, kind)
      : undefined,
  )
  const [errors, setErrors] = useState<InvoiceValidationError[]>([])
  const [columns, setColumns] = useState<InvoiceColumnPreference[]>(() =>
    loadInvoiceColumnPreferences(kind),
  )
  const [printInvoice, setPrintInvoice] = useState<Invoice | undefined>()
  const [isFavorite, setIsFavorite] = useState(() =>
    favoritesStore.isFavorite(currentContext.userId, moduleId),
  )
  const [messageApi, messageContext] = message.useMessage()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const focusSearch = () =>
    searchWrapRef.current?.querySelector('input')?.focus()
  const editingRef = useRef<Invoice | undefined>(undefined)
  useEffect(() => {
    editingRef.current = editing
  }, [editing])

  const invoices = useMemo(
    () => allInvoices.filter((invoice) => invoice.kind === kind),
    [allInvoices, kind],
  )

  // ملفات القيود تُقرأ من حفظ القيود وتُحدّث إن تغيرت في تبويب آخر
  useEffect(() => {
    const onJournalData = () => {
      const loaded = loadJournalData().files
      setFiles((prev) =>
        JSON.stringify(prev) === JSON.stringify(loaded) ? prev : loaded,
      )
    }
    window.addEventListener(JOURNAL_DATA_EVENT, onJournalData)
    return () => window.removeEventListener(JOURNAL_DATA_EVENT, onJournalData)
  }, [])

  const persist = useCallback((next: Invoice[]) => {
    setAllInvoices(next)
    saveInvoices(next)
    // حركة أي سطر مرتبط بملف تظهر داخل ملفه في القيود اليومية
    syncInvoiceMovements(next)
  }, [])

  // أسماء العملاء والموردين من صفحتهما، فمن يُضاف هناك يظهر هنا
  const [, setPartiesVersion] = useState(0)
  useEffect(() => {
    const onPartiesData = () => setPartiesVersion((v) => v + 1)
    window.addEventListener(PARTIES_DATA_EVENT, onPartiesData)
    return () => window.removeEventListener(PARTIES_DATA_EVENT, onPartiesData)
  }, [])
  const partyLabel = useCallback(
    (partyId: string) => invoicePartyLabel(t, partyId),
    [t],
  )

  const filtered = useMemo(() => {
    let result = searchInvoices(invoices, query, {
      partyLabel,
      itemLabel: (itemId) => {
        const item = invoiceItems.find((i) => i.id === itemId)
        return item ? `${item.code} ${t(item.nameKey)} ${item.barcode}` : itemId
      },
      fileLabel: (fileId) => {
        const file = files.find((f) => f.id === fileId)
        return file ? `${file.code} ${fileTitle(t, file)}` : fileId
      },
      text: (value) => displayText(t, value),
    })
    if (statusFilter) result = result.filter((i) => i.status === statusFilter)
    if (partyFilter) result = result.filter((i) => i.partyId === partyFilter)
    if (dateFrom) result = result.filter((i) => i.date >= dateFrom)
    if (dateTo) result = result.filter((i) => i.date <= dateTo)
    return result
  }, [invoices, query, partyLabel, files, t, statusFilter, partyFilter, dateFrom, dateTo])

  const summaryNet = useMemo(
    () =>
      filtered
        .filter((i) => i.status !== 'cancelled')
        .reduce((sum, i) => sum + invoiceTotals(i).net, 0),
    [filtered],
  )

  // ملخصات قائمة المبيعات فارغة افتراضيًا ولا تظهر إلا بعد بحث أو فلترة
  const searched = Boolean(
    query.trim() || statusFilter || partyFilter || dateFrom || dateTo,
  )

  const upsert = useCallback(
    (invoice: Invoice) => {
      const next = allInvoices.some((i) => i.id === invoice.id)
        ? allInvoices.map((i) => (i.id === invoice.id ? invoice : i))
        : [invoice, ...allInvoices]
      persist(next)
      return next
    },
    [allInvoices, persist],
  )

  const openNew = useCallback(() => {
    setErrors([])
    setEditing(newInvoice(allInvoices, kind))
  }, [allInvoices, kind])

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setSearchParams({}, { replace: true })
    }
    // مرة واحدة عند الوصول بالرابط
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openExisting = useCallback((invoice: Invoice) => {
    setErrors([])
    const clone = structuredClone(invoice)
    setEditing(invoice.status === 'draft' ? padInvoiceLines(clone) : clone)
  }, [])

  const saveDraft = useCallback(() => {
    const current = editingRef.current
    if (!current || current.status !== 'draft') return false
    const validation = validateInvoice(current, allInvoices)
    if (validation.length) {
      setErrors(validation)
      return false
    }
    const saved = { ...stripEmptyInvoiceLines(current), status: 'draft' as const }
    upsert(saved)
    setEditing(padInvoiceLines(saved))
    setErrors([])
    messageApi.success(t('invoices.saved'))
    return true
  }, [allInvoices, messageApi, t, upsert])

  const post = useCallback(() => {
    const current = editingRef.current
    if (!current || current.status !== 'draft') return false
    const validation = validateInvoice(current, allInvoices)
    if (validation.length) {
      setErrors(validation)
      return false
    }
    const posted = { ...stripEmptyInvoiceLines(current), status: 'posted' as const }
    upsert(posted)
    setEditing(posted)
    setErrors([])
    messageApi.success(t('invoices.postedOk'))
    return true
  }, [allInvoices, messageApi, t, upsert])

  const cancelInvoice = useCallback(
    (invoice: Invoice) => {
      Modal.confirm({
        title: t('invoices.cancelConfirmTitle'),
        content: t('invoices.cancelConfirmBody'),
        okText: t('common.confirm'),
        cancelText: t('common.cancel'),
        okButtonProps: { danger: true, autoFocus: true },
        onOk: () => {
          const cancelled = {
            ...stripEmptyInvoiceLines(invoice),
            status: 'cancelled' as const,
          }
          upsert(cancelled)
          if (editingRef.current?.id === invoice.id) setEditing(cancelled)
        },
      })
    },
    [t, upsert],
  )

  const copy = useCallback(
    (invoice: Invoice) => {
      setErrors([])
      setEditing(copyInvoice(invoice, allInvoices))
    },
    [allInvoices],
  )

  const exportCsv = () => {
    const csv = invoicesToCsv(filtered, (invoice) => ({
      [t('invoices.number')]: invoice.number,
      [t('invoices.date')]: invoice.date,
      [t(isSales ? 'invoices.partyCustomer' : 'invoices.partySupplier')]:
        invoice.partyId ? partyLabel(invoice.partyId) : '',
      [t('journal.status')]: t(`journal.statuses.${invoice.status}`),
      [t('invoices.net')]: String(invoiceTotals(invoice).net),
      [t('journal.reference')]: invoice.reference,
    }))
    const url = URL.createObjectURL(
      new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `${kind}-invoices.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const print = (invoice: Invoice) => setPrintInvoice(invoice)

  // اختصارات الشاشة المعلنة في المساعدة تصل من الطبقة العامة حدثًا،
  // ولا تستجيب الشاشة إلا وهي ظاهرة لا مخفية في تبويب آخر
  useEffect(() => {
    const onPageAction = (event: Event) => {
      if (rootRef.current?.closest('[hidden]')) return
      const action = (event as CustomEvent<string>).detail
      if (action === 'newDocument') {
        event.preventDefault()
        openNew()
      } else if (action === 'focusSearch') {
        event.preventDefault()
        setEditing(undefined)
        requestAnimationFrame(focusSearch)
      } else if (action === 'saveDocument' && editingRef.current) {
        event.preventDefault()
        saveDraft()
      } else if (action === 'postDocument' && editingRef.current) {
        event.preventDefault()
        post()
      } else if (action === 'printDocument' && editingRef.current) {
        event.preventDefault()
        print(editingRef.current)
      }
    }
    window.addEventListener('tm-tech-page-action', onPageAction)
    return () => window.removeEventListener('tm-tech-page-action', onPageAction)
  }, [openNew, post, saveDraft])

  const onColumnsChange = (next: InvoiceColumnPreference[]) => {
    setColumns(next)
    saveInvoiceColumnPreferences(kind, next)
  }

  const partyOptions = invoicePartyOptions(
    t,
    isSales ? 'customer' : 'supplier',
  )

  const tableColumns: AppTableColumns<Invoice> = [
    { title: t('invoices.number'), dataIndex: 'number', width: 130 },
    { title: t('invoices.date'), dataIndex: 'date', width: 130 },
    {
      title: t(isSales ? 'invoices.partyCustomer' : 'invoices.partySupplier'),
      dataIndex: 'partyId',
      render: (partyId?: string) => (partyId ? partyLabel(partyId) : '—'),
    },
    {
      title: t('journal.description'),
      dataIndex: 'description',
      render: (value: string) => displayText(t, value),
    },
    { title: t('journal.reference'), dataIndex: 'reference', width: 130 },
    {
      title: t('invoices.paymentType'),
      dataIndex: 'paymentType',
      width: 110,
      render: (value: Invoice['paymentType']) => t(`invoices.${value}`),
    },
    {
      title: t('invoices.net'),
      key: 'net',
      width: 140,
      align: 'end',
      render: (_, invoice) => formatNumber(invoiceTotals(invoice).net),
    },
    {
      title: t('invoices.remaining'),
      key: 'remaining',
      width: 130,
      align: 'end',
      render: (_, invoice) => formatNumber(invoiceTotals(invoice).remaining),
    },
    {
      title: t('journal.status'),
      dataIndex: 'status',
      width: 120,
      render: (status: InvoiceStatus) => (
        <Tag
          color={status === 'posted' ? 'green' : status === 'cancelled' ? 'red' : 'gold'}
        >
          {t(`journal.statuses.${status}`)}
        </Tag>
      ),
    },
    {
      title: t('journal.actions'),
      key: 'actions',
      width: 80,
      render: (_, invoice) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              {
                key: 'open',
                label:
                  invoice.status === 'draft' ? t('invoices.edit') : t('journal.open'),
                onClick: () => openExisting(invoice),
              },
              { key: 'copy', label: t('journal.copy'), onClick: () => copy(invoice) },
              {
                key: 'print',
                label: t('journal.printPreview'),
                onClick: () => print(invoice),
              },
              ...(invoice.status !== 'cancelled'
                ? [
                    {
                      key: 'cancel',
                      danger: true,
                      label: t('journal.cancelEntry'),
                      onClick: () => cancelInvoice(invoice),
                    },
                  ]
                : []),
            ],
          }}
        >
          <AppButton
            type="text"
            size="small"
            aria-label={t('journal.actions')}
            icon={<MoreOutlined />}
            onClick={(event) => event.stopPropagation()}
          />
        </Dropdown>
      ),
    },
  ]

  // أسهم القائمة تنقل التركيز بين صفوفها وEnter يفتح الفاتورة
  const onListKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement
    if (event.key === 'Escape' && !editing) {
      setQuery('')
      focusSearch()
      return
    }
    const row = target.closest<HTMLElement>('[data-invoice-row]')
    if (!row) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const rows = Array.from(
        rootRef.current?.querySelectorAll<HTMLElement>('[data-invoice-row]') ?? [],
      )
      const index = rows.indexOf(row)
      const next = rows[index + (event.key === 'ArrowDown' ? 1 : -1)]
      next?.focus()
    }
  }

  return (
    <div className="invoice-page" ref={rootRef} onKeyDown={onListKeyDown}>
      {messageContext}
      <AppCard
        title={
          <span>
            {t(isSales ? 'invoices.salesTitle' : 'invoices.purchaseTitle')}{' '}
            <AppButton
              type="text"
              size="small"
              aria-label={isFavorite ? t('home.removeFavorite') : t('home.addFavorite')}
              aria-pressed={isFavorite}
              icon={isFavorite ? <StarFilled /> : <StarOutlined />}
              onClick={() => {
                favoritesStore.toggle(currentContext.userId, moduleId)
                setIsFavorite(!isFavorite)
              }}
            />
          </span>
        }
        extra={
          !editing && (
            <Space wrap>
              <Dropdown
                trigger={['click']}
                menu={{
                  items: [
                    {
                      key: 'export',
                      label: t('journal.export'),
                      onClick: exportCsv,
                    },
                  ],
                }}
              >
                <AppButton>{t('journal.actions')}</AppButton>
              </Dropdown>
              <AppButton type="primary" icon={<PlusOutlined />} onClick={openNew}>
                {t(isSales ? 'invoices.newSales' : 'invoices.newPurchase')} (Alt+N)
              </AppButton>
            </Space>
          )
        }
      >
        {editing ? (
          <InvoiceEditor
            invoice={editing}
            files={files}
            columns={columns}
            onColumnsChange={onColumnsChange}
            errors={errors}
            onChange={setEditing}
            onBack={() => {
              setEditing(undefined)
              requestAnimationFrame(focusSearch)
            }}
            onSaveDraft={() => saveDraft()}
            onPost={() => post()}
            onCancelInvoice={() => cancelInvoice(editing)}
            onCopy={() => copy(editing)}
            onPrint={() => print(editing)}
          />
        ) : (
          <>
            {isSales && (
              <p className="invoice-list-phrase">
                {t('invoices.searchEditSales')}
              </p>
            )}
            {/* خانات البحث والفلاتر أول ما يظهر عند الدخول */}
            <div className="invoice-filters">
              <div ref={searchWrapRef}>
              <AppInput
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('invoices.searchPlaceholder')}
                prefix={<SearchOutlined />}
                aria-label={t('invoices.searchPlaceholder')}
              />
              </div>
              <AppSelect
                aria-label={t('journal.status')}
                placeholder={t('journal.allStatuses')}
                value={statusFilter}
                allowClear
                style={{ width: '100%' }}
                options={(['draft', 'posted', 'cancelled'] as InvoiceStatus[]).map(
                  (status) => ({
                    value: status,
                    label: t(`journal.statuses.${status}`),
                  }),
                )}
                onChange={(value) => setStatusFilter(value)}
              />
              <AppSelect
                aria-label={t(isSales ? 'invoices.partyCustomer' : 'invoices.partySupplier')}
                placeholder={t('invoices.allParties')}
                value={partyFilter}
                allowClear
                showSearch
                optionFilterProp="label"
                style={{ width: '100%' }}
                options={partyOptions}
                onChange={(value) => setPartyFilter(value)}
              />
              {isSales ? (
                <div className="invoice-date-range">
                  <AppDateRange
                    from={dateFrom}
                    to={dateTo}
                    fromLabel={t('invoices.dateFrom')}
                    toLabel={t('invoices.dateTo')}
                    onFromChange={setDateFrom}
                    onToChange={setDateTo}
                  />
                </div>
              ) : (
                <>
                  <AppInput
                    type="date"
                    aria-label={t('invoices.dateFrom')}
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                  <AppInput
                    type="date"
                    aria-label={t('invoices.dateTo')}
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </>
              )}
            </div>
            {(!isSales || searched) && (
              <div className="invoice-summary">
                {t('invoices.summary')}: {formatNumber(filtered.length)} ·{' '}
                {t('invoices.net')}: {formatNumber(summaryNet)}
              </div>
            )}
            <AppTable<Invoice>
              scroll={{ x: 1150 }}
              columns={tableColumns}
              dataSource={filtered}
              rowKey="id"
              locale={{ emptyText: t('invoices.noInvoices') }}
              onRow={(invoice) => ({
                'data-invoice-row': invoice.id,
                tabIndex: 0,
                'aria-label': `${invoice.number} ${invoice.partyId ? partyLabel(invoice.partyId) : ''}`,
                onClick: () => openExisting(invoice),
                onKeyDown: (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    // زر الإجراءات داخل الصف له Enter الخاص به
                    if ((event.target as HTMLElement).closest('button')) return
                    event.preventDefault()
                    openExisting(invoice)
                  }
                },
              })}
            />
          </>
        )}
      </AppCard>

      <AppModal
        title={t('journal.printPreview')}
        open={printInvoice !== undefined}
        onCancel={() => setPrintInvoice(undefined)}
        footer={
          <Space>
            <AppButton onClick={() => setPrintInvoice(undefined)}>
              {t('common.cancel')}
            </AppButton>
            <AppButton
              type="primary"
              autoFocus
              onClick={() => {
                document.body.classList.add('invoice-printing')
                window.print()
                document.body.classList.remove('invoice-printing')
              }}
            >
              {t('journal.print')}
            </AppButton>
          </Space>
        }
      >
        {printInvoice && (
          <div className="invoice-print-area">
            <h3>
              {t(isSales ? 'invoices.salesTitle' : 'invoices.purchaseTitle')} —{' '}
              {printInvoice.number}
            </h3>
            <p>
              {t('invoices.date')}: {printInvoice.date} ·{' '}
              {printInvoice.partyId ? partyLabel(printInvoice.partyId) : ''} ·{' '}
              {t(`journal.statuses.${printInvoice.status}`)}
            </p>
            <AppTable
              size="small"
              pagination={false}
              rowKey="id"
              dataSource={filledInvoiceLines(printInvoice.lines)}
              columns={[
                {
                  title: t('invoices.columns.item'),
                  dataIndex: 'itemId',
                  render: (itemId?: string) => {
                    const item = invoiceItems.find((i) => i.id === itemId)
                    return item ? `${item.code} — ${t(item.nameKey)}` : '—'
                  },
                },
                { title: t('invoices.columns.quantity'), dataIndex: 'quantity' },
                {
                  title: t('invoices.columns.unitPrice'),
                  dataIndex: 'unitPrice',
                  render: (value: number) => formatNumber(value),
                },
                {
                  title: t('invoices.columns.lineTotal'),
                  key: 'total',
                  render: (_, line) =>
                    formatNumber(
                      filledInvoiceLines(printInvoice.lines)
                        .filter((l) => l.id === line.id)
                        .reduce(
                          (sum, l) =>
                            sum +
                            l.quantity *
                              l.unitPrice *
                              (1 - l.discountPercent / 100) *
                              (1 + l.taxPercent / 100),
                          0,
                        ),
                    ),
                },
              ]}
            />
            <p>
              {t('invoices.net')}: {formatNumber(invoiceTotals(printInvoice).net)}{' '}
              {printInvoice.currency} · {t('invoices.remaining')}:{' '}
              {formatNumber(invoiceTotals(printInvoice).remaining)}
            </p>
          </div>
        )}
      </AppModal>
    </div>
  )
}

export default InvoicesPage
