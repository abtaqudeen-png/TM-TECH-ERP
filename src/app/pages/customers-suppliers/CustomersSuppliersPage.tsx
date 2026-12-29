// شاشة العملاء والموردين: بحث وفرز أولًا وزرا إضافة عميل ومورد،
// ثم نموذج ملف وكشف حساب مبسط. واجهات تفاعلية فقط ببيانات وهمية
// وحفظ محلي تجريبي يبقى بعد إعادة التحميل حتى ربط الباك إند.
// العمل كله بالكيبورد: Alt+N عميل جديد، Alt+Shift+N مورد جديد،
// Alt+F بحث، أسهم وEnter لفتح سجل، F9 حفظ، Esc رجوع.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DownloadOutlined,
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons'
import { Collapse, Dropdown, Modal, Segmented, Space, Tag, message } from 'antd'
import { useTranslation } from 'react-i18next'

import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'
import AppCheckbox from '../../../components/forms/AppCheckbox'
import AppInput from '../../../components/forms/AppInput'
import AppModal from '../../../components/feedback/AppModal'
import AppSelect from '../../../components/forms/AppSelect'
import AppTable from '../../../components/data-display/AppTable'
import type { AppTableColumns } from '../../../components/data-display/AppTable'
import AppTextArea from '../../../components/forms/AppTextArea'
import { favoritesStore } from '../../favorites'
import { currentContext } from '../../modules'
import { formatNumber } from '../../../i18n/format'
import { chartAccounts } from '../journal-entries/journal.mock'
import { accountLabel, displayText, fileTitle } from '../journal-entries/journal.helpers'
import { loadJournalData } from '../journal-entries/journal.storage'
import { loadInvoices } from '../invoices/invoice.storage'
import { partyCurrencies } from './party.mock'
import {
  loadPartiesData,
  resetPartiesData,
  savePartiesData,
} from './party.storage'
import type { PartiesDemoData } from './party.storage'
import {
  newParty,
  partyBalance,
  partyHasMovements,
  partyStatement,
  searchParties,
  validateParty,
} from './party.service'
import type { PartyValidationError } from './party.service'
import { partyDisplayName } from './party.bridge'
import type { Party, PartyKind, PartyStatus } from './party.types'
import './CustomersSuppliersPage.css'

type KindTab = 'all' | PartyKind

interface Props {
  // تبويب أو نموذج يفتح مباشرة من اختصارات قائمة المزيد
  initialTab?: KindTab
  initialNew?: PartyKind
}

function CustomersSuppliersPage({ initialTab = 'all', initialNew }: Props) {
  const { t } = useTranslation()
  const [data, setData] = useState<PartiesDemoData>(loadPartiesData)
  const [invoices] = useState(loadInvoices)
  const [files] = useState(() => loadJournalData().files)
  const [tab, setTab] = useState<KindTab>(initialNew ?? initialTab)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>()
  const [currencyFilter, setCurrencyFilter] = useState<string | undefined>()
  const [statusFilter, setStatusFilter] = useState<PartyStatus | undefined>()
  const [editing, setEditing] = useState<Party | undefined>(() =>
    initialNew ? newParty(loadPartiesData().parties, initialNew) : undefined,
  )
  const [errors, setErrors] = useState<PartyValidationError[]>([])
  const [allowCodeEdit, setAllowCodeEdit] = useState(false)
  const [newCategory, setNewCategory] = useState('')
  const [statementParty, setStatementParty] = useState<Party | undefined>()
  const [isFavorite, setIsFavorite] = useState(() =>
    favoritesStore.isFavorite(currentContext.userId, 'customers'),
  )
  const [messageApi, messageContext] = message.useMessage()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const focusSearch = () => searchWrapRef.current?.querySelector('input')?.focus()
  const editingRef = useRef<Party | undefined>(undefined)
  useEffect(() => {
    editingRef.current = editing
  }, [editing])

  const persist = useCallback((next: PartiesDemoData) => {
    setData(next)
    savePartiesData(next)
  }, [])

  const nameOf = useCallback((party: Party) => partyDisplayName(t, party), [t])
  const categoryName = useCallback(
    (party: Party) => {
      const category = data.categories.find((c) => c.id === party.categoryId)
      return category ? displayText(t, category.name) : ''
    },
    [data.categories, t],
  )
  const cityName = useCallback(
    (party: Party) => displayText(t, party.city),
    [t],
  )

  const filtered = useMemo(() => {
    let result = searchParties(data.parties, query, {
      name: nameOf,
      category: categoryName,
      city: cityName,
    })
    if (tab !== 'all') result = result.filter((p) => p.kind === tab)
    if (categoryFilter) result = result.filter((p) => p.categoryId === categoryFilter)
    if (currencyFilter) result = result.filter((p) => p.currency === currencyFilter)
    if (statusFilter) result = result.filter((p) => p.status === statusFilter)
    return result
  }, [data.parties, query, nameOf, categoryName, cityName, tab, categoryFilter, currencyFilter, statusFilter])

  const summary = useMemo(
    () => ({
      customers: filtered.filter((p) => p.kind === 'customer').length,
      suppliers: filtered.filter((p) => p.kind === 'supplier').length,
      balance: filtered.reduce((sum, p) => sum + partyBalance(p, invoices), 0),
    }),
    [filtered, invoices],
  )

  const openNew = useCallback(
    (kind: PartyKind) => {
      setErrors([])
      setAllowCodeEdit(false)
      setEditing(newParty(data.parties, kind))
    },
    [data.parties],
  )

  const save = useCallback(() => {
    const current = editingRef.current
    if (!current) return false
    const validation = validateParty(current, data.parties, nameOf)
    if (validation.length) {
      setErrors(validation)
      return false
    }
    const parties = data.parties.some((p) => p.id === current.id)
      ? data.parties.map((p) => (p.id === current.id ? current : p))
      : [current, ...data.parties]
    persist({ ...data, parties })
    setEditing(current)
    setErrors([])
    messageApi.success(t('parties.saved'))
    return true
  }, [data, messageApi, nameOf, persist, t])

  // إيقاف بدل حذف من له حركات، حتى لا تضيع حركاته من التقارير
  const suspend = useCallback(
    (party: Party) => {
      const hasMovements = partyHasMovements(party, invoices)
      Modal.confirm({
        title: t('parties.suspendConfirmTitle'),
        content: hasMovements
          ? t('parties.suspendHasMovements')
          : t('parties.suspendConfirmBody'),
        okText: t('common.confirm'),
        cancelText: t('common.cancel'),
        okButtonProps: { danger: true, autoFocus: true },
        onOk: () => {
          const parties = data.parties.map((p) =>
            p.id === party.id ? { ...p, status: 'suspended' as const } : p,
          )
          persist({ ...data, parties })
          if (editingRef.current?.id === party.id) {
            setEditing({ ...party, status: 'suspended' })
          }
        },
      })
    },
    [data, invoices, persist, t],
  )

  const resetDemo = () => {
    Modal.confirm({
      title: t('journal.resetDemo'),
      content: t('parties.resetConfirmBody'),
      okText: t('common.confirm'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: true, autoFocus: true },
      onOk: () => {
        const fresh = resetPartiesData()
        persist(fresh)
        setEditing(undefined)
      },
    })
  }

  const exportCsv = () => {
    const header = [
      t('parties.code'), t('parties.name'), t('parties.kind'),
      t('parties.category'), t('parties.currency'), t('parties.mobile'),
      t('parties.balance'), t('journal.status'),
    ]
    const rows = filtered.map((p) => [
      p.code, nameOf(p), t(`parties.kinds.${p.kind}`), categoryName(p),
      p.currency, p.mobile, String(partyBalance(p, invoices)),
      t(`parties.statuses.${p.status}`),
    ])
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const url = URL.createObjectURL(
      new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'customers-suppliers.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  // اختصارات الشاشة تصل من الطبقة العامة، ولا تستجيب الشاشة مخفية في تبويب
  useEffect(() => {
    const onPageAction = (event: Event) => {
      if (rootRef.current?.closest('[hidden]')) return
      const action = (event as CustomEvent<string>).detail
      if (action === 'newDocument') {
        event.preventDefault()
        openNew('customer')
      } else if (action === 'newSupplierDocument') {
        event.preventDefault()
        openNew('supplier')
      } else if (action === 'focusSearch') {
        event.preventDefault()
        setEditing(undefined)
        requestAnimationFrame(focusSearch)
      } else if (action === 'saveDocument' && editingRef.current) {
        event.preventDefault()
        save()
      }
    }
    window.addEventListener('tm-tech-page-action', onPageAction)
    return () => window.removeEventListener('tm-tech-page-action', onPageAction)
  }, [openNew, save])

  const patch = (partial: Partial<Party>) =>
    setEditing((prev) => (prev ? { ...prev, ...partial } : prev))

  const addCategory = () => {
    if (!editing || !newCategory.trim()) return
    const category = {
      id: `cat-${Date.now()}`,
      name: newCategory.trim(),
      kind: editing.kind,
    } as const
    persist({ ...data, categories: [...data.categories, category] })
    patch({ categoryId: category.id })
    setNewCategory('')
  }

  const categoryOptions = (kind?: PartyKind) =>
    data.categories
      .filter((c) => !kind || c.kind === 'both' || c.kind === kind)
      .map((c) => ({ value: c.id, label: displayText(t, c.name) }))

  const tableColumns: AppTableColumns<Party> = [
    { title: t('parties.code'), dataIndex: 'code', width: 110 },
    {
      title: t('parties.name'),
      dataIndex: 'name',
      render: (_, party) => nameOf(party),
    },
    {
      title: t('parties.kind'),
      dataIndex: 'kind',
      width: 100,
      render: (kind: PartyKind) => t(`parties.kinds.${kind}`),
    },
    {
      title: t('parties.category'),
      key: 'category',
      render: (_, party) => categoryName(party) || '—',
    },
    { title: t('parties.currency'), dataIndex: 'currency', width: 90 },
    {
      title: t('parties.mobileWhatsapp'),
      key: 'phone',
      render: (_, party) => party.mobile || party.whatsapp || '—',
    },
    {
      title: t('parties.balance'),
      key: 'balance',
      width: 130,
      align: 'end',
      render: (_, party) => formatNumber(partyBalance(party, invoices)),
    },
    {
      title: t('journal.status'),
      dataIndex: 'status',
      width: 110,
      render: (status: PartyStatus) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {t(`parties.statuses.${status}`)}
        </Tag>
      ),
    },
    {
      title: t('journal.actions'),
      key: 'actions',
      width: 80,
      render: (_, party) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              {
                key: 'open',
                label: t('parties.edit'),
                onClick: () => {
                  setErrors([])
                  setAllowCodeEdit(false)
                  setEditing(structuredClone(party))
                },
              },
              {
                key: 'statement',
                label: t('parties.statement'),
                onClick: () => setStatementParty(party),
              },
              ...(party.status === 'active'
                ? [
                    {
                      key: 'suspend',
                      danger: true,
                      label: t('parties.suspend'),
                      onClick: () => suspend(party),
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

  const onListKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement
    if (event.key === 'Escape') {
      if (target.closest('.ant-select-open, .ant-dropdown-open, .ant-modal-wrap')) return
      if (editing) {
        event.preventDefault()
        setEditing(undefined)
        requestAnimationFrame(focusSearch)
      } else {
        setQuery('')
        focusSearch()
      }
      return
    }
    const row = target.closest<HTMLElement>('[data-party-row]')
    if (!row) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const rows = Array.from(
        rootRef.current?.querySelectorAll<HTMLElement>('[data-party-row]') ?? [],
      )
      const index = rows.indexOf(row)
      rows[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus()
    }
  }

  const statementLines = statementParty
    ? partyStatement(statementParty, invoices, {
        opening: t('parties.openingBalance'),
        invoice: (invoice) =>
          `${t(invoice.kind === 'sales' ? 'invoices.salesTitle' : 'invoices.purchaseTitle')} ${invoice.number}`,
      })
    : []

  return (
    <div className="party-page" ref={rootRef} onKeyDown={onListKeyDown}>
      {messageContext}
      <AppCard
        title={
          <span>
            {t('modules.customers.title')}{' '}
            <AppButton
              type="text"
              size="small"
              aria-label={isFavorite ? t('home.removeFavorite') : t('home.addFavorite')}
              aria-pressed={isFavorite}
              icon={isFavorite ? <StarFilled /> : <StarOutlined />}
              onClick={() => {
                favoritesStore.toggle(currentContext.userId, 'customers')
                setIsFavorite(!isFavorite)
              }}
            />
          </span>
        }
        extra={
          !editing && (
            <Space wrap>
              <AppButton onClick={resetDemo}>{t('journal.resetDemo')}</AppButton>
              <AppButton icon={<DownloadOutlined />} onClick={exportCsv}>
                {t('journal.export')}
              </AppButton>
              <AppButton icon={<PlusOutlined />} onClick={() => openNew('supplier')}>
                {t('parties.newSupplier')} (Alt+Shift+N)
              </AppButton>
              <AppButton type="primary" icon={<PlusOutlined />} onClick={() => openNew('customer')}>
                {t('parties.newCustomer')} (Alt+N)
              </AppButton>
            </Space>
          )
        }
      >
        <p className="party-hint">
          {t('parties.subtitle')} · {t('parties.demoHint')}
        </p>

        {editing ? (
          <div className="party-editor">
            <Space wrap className="party-editor-bar">
              <AppButton
                onClick={() => {
                  setEditing(undefined)
                  requestAnimationFrame(focusSearch)
                }}
              >
                {t('journal.backToList')}
              </AppButton>
              <Tag color="gold">
                {t(editing.kind === 'customer' ? 'parties.newCustomer' : 'parties.newSupplier')}
              </Tag>
              <span className="party-hint">{t('parties.keyboardHint')}</span>
            </Space>

            {errors.length > 0 && (
              <div className="party-errors" role="alert">
                {errors.map((error) => (
                  <div key={error}>{t(error)}</div>
                ))}
              </div>
            )}

            <div className="party-grid">
              <label>
                {t('parties.code')}
                <AppInput
                  aria-label={t('parties.code')}
                  value={editing.code}
                  disabled={!allowCodeEdit}
                  onChange={(e) => patch({ code: e.target.value })}
                />
              </label>
              <label className="party-span-2">
                {t('parties.name')} *
                <AppInput
                  autoFocus
                  aria-label={t('parties.name')}
                  value={nameOf(editing) === editing.name ? editing.name : nameOf(editing)}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
              <label>
                {t('parties.kind')}
                <AppSelect
                  aria-label={t('parties.kind')}
                  value={editing.kind}
                  allowClear={false}
                  style={{ width: '100%' }}
                  options={(['customer', 'supplier'] as PartyKind[]).map((kind) => ({
                    value: kind,
                    label: t(`parties.kinds.${kind}`),
                  }))}
                  onChange={(value) => patch({ kind: value })}
                />
              </label>
              <label>
                {t('parties.category')}
                <AppSelect
                  aria-label={t('parties.category')}
                  value={editing.categoryId}
                  showSearch
                  optionFilterProp="label"
                  placeholder={t('journal.optional')}
                  style={{ width: '100%' }}
                  options={categoryOptions(editing.kind)}
                  onChange={(value) => patch({ categoryId: value })}
                />
              </label>
              <label>
                {t('parties.newCategory')}
                <Space.Compact style={{ width: '100%' }}>
                  <AppInput
                    aria-label={t('parties.newCategory')}
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onPressEnter={addCategory}
                  />
                  <AppButton onClick={addCategory}>{t('parties.addCategory')}</AppButton>
                </Space.Compact>
              </label>
              <label>
                {t('parties.currency')}
                <AppSelect
                  aria-label={t('parties.currency')}
                  value={editing.currency}
                  allowClear={false}
                  style={{ width: '100%' }}
                  options={partyCurrencies.map((currency) => ({
                    value: currency,
                    label: currency,
                  }))}
                  onChange={(value) => patch({ currency: value })}
                />
              </label>
              <label>
                {t('parties.mobile')}
                <AppInput
                  aria-label={t('parties.mobile')}
                  value={editing.mobile}
                  inputMode="tel"
                  onChange={(e) => patch({ mobile: e.target.value })}
                />
              </label>
              <label>
                {t('parties.whatsapp')}
                <AppInput
                  aria-label={t('parties.whatsapp')}
                  value={editing.whatsapp}
                  inputMode="tel"
                  onChange={(e) => patch({ whatsapp: e.target.value })}
                />
              </label>
              <label>
                {t('parties.city')}
                <AppInput
                  aria-label={t('parties.city')}
                  value={cityName(editing)}
                  onChange={(e) => patch({ city: e.target.value })}
                />
              </label>
            </div>
            <p className="party-hint">{t('parties.currencyHint')}</p>

            <Collapse
              items={[
                {
                  key: 'extra',
                  label: t('invoices.moreOptions'),
                  children: (
                    <div className="party-grid">
                      <label>
                        {t('parties.taxNumber')}
                        <AppInput
                          aria-label={t('parties.taxNumber')}
                          value={editing.taxNumber}
                          inputMode="numeric"
                          onChange={(e) => patch({ taxNumber: e.target.value })}
                        />
                      </label>
                      <label>
                        {t('parties.commercialRegister')}
                        <AppInput
                          aria-label={t('parties.commercialRegister')}
                          value={editing.commercialRegister}
                          onChange={(e) => patch({ commercialRegister: e.target.value })}
                        />
                      </label>
                      <label>
                        {t('parties.email')}
                        <AppInput
                          aria-label={t('parties.email')}
                          value={editing.email}
                          inputMode="email"
                          onChange={(e) => patch({ email: e.target.value })}
                        />
                      </label>
                      <label>
                        {t('parties.contactPerson')}
                        <AppInput
                          aria-label={t('parties.contactPerson')}
                          value={displayText(t, editing.contactPerson)}
                          onChange={(e) => patch({ contactPerson: e.target.value })}
                        />
                      </label>
                      <label className="party-span-2">
                        {t('parties.address')}
                        <AppInput
                          aria-label={t('parties.address')}
                          value={editing.address}
                          onChange={(e) => patch({ address: e.target.value })}
                        />
                      </label>
                      <label>
                        {t('parties.creditLimit')}
                        <AppInput
                          aria-label={t('parties.creditLimit')}
                          type="number"
                          value={editing.creditLimit}
                          onChange={(e) => patch({ creditLimit: Number(e.target.value) || 0 })}
                        />
                      </label>
                      <label>
                        {t('parties.paymentTermsDays')}
                        <AppInput
                          aria-label={t('parties.paymentTermsDays')}
                          type="number"
                          value={editing.paymentTermsDays}
                          onChange={(e) =>
                            patch({ paymentTermsDays: Number(e.target.value) || 0 })
                          }
                        />
                      </label>
                      <label>
                        {t('parties.openingDebit')}
                        <AppInput
                          aria-label={t('parties.openingDebit')}
                          type="number"
                          value={editing.openingDebit}
                          onChange={(e) => patch({ openingDebit: Number(e.target.value) || 0 })}
                        />
                      </label>
                      <label>
                        {t('parties.openingCredit')}
                        <AppInput
                          aria-label={t('parties.openingCredit')}
                          type="number"
                          value={editing.openingCredit}
                          onChange={(e) =>
                            patch({ openingCredit: Number(e.target.value) || 0 })
                          }
                        />
                      </label>
                      <label>
                        {t('parties.linkedAccount')}
                        <AppSelect
                          aria-label={t('parties.linkedAccount')}
                          value={editing.accountId}
                          showSearch
                          optionFilterProp="label"
                          placeholder={t('journal.optional')}
                          style={{ width: '100%' }}
                          options={chartAccounts
                            .filter((a) => a.postable)
                            .map((a) => ({
                              value: a.id,
                              label: accountLabel(t, a.id),
                            }))}
                          onChange={(value) => patch({ accountId: value })}
                        />
                      </label>
                      <label>
                        {t('parties.linkedFile')}
                        <AppSelect
                          aria-label={t('parties.linkedFile')}
                          value={editing.fileId}
                          showSearch
                          optionFilterProp="label"
                          placeholder={t('journal.optional')}
                          style={{ width: '100%' }}
                          options={files.map((f) => ({
                            value: f.id,
                            label: `${f.code} — ${fileTitle(t, f)}`,
                          }))}
                          onChange={(value) => patch({ fileId: value })}
                        />
                      </label>
                      <label>
                        {t('journal.status')}
                        <AppSelect
                          aria-label={t('journal.status')}
                          value={editing.status}
                          allowClear={false}
                          style={{ width: '100%' }}
                          options={(['active', 'suspended'] as PartyStatus[]).map(
                            (status) => ({
                              value: status,
                              label: t(`parties.statuses.${status}`),
                            }),
                          )}
                          onChange={(value) => patch({ status: value })}
                        />
                      </label>
                      <label className="party-checkbox">
                        <AppCheckbox
                          checked={allowCodeEdit}
                          onChange={(e) => setAllowCodeEdit(e.target.checked)}
                        >
                          {t('parties.allowCodeEdit')}
                        </AppCheckbox>
                      </label>
                      <label className="party-span-2">
                        {t('journal.columns.notes')}
                        <AppTextArea
                          aria-label={t('journal.columns.notes')}
                          value={editing.notes}
                          rows={2}
                          onChange={(e) => patch({ notes: e.target.value })}
                        />
                      </label>
                    </div>
                  ),
                },
              ]}
            />
            <p className="party-hint">{t('parties.chartHint')}</p>

            <Space wrap>
              <AppButton type="primary" onClick={() => save()}>
                {t('parties.save')} (F9)
              </AppButton>
              <AppButton onClick={() => setStatementParty(editing)}>
                {t('parties.statement')}
              </AppButton>
              {editing.status === 'active' &&
                data.parties.some((p) => p.id === editing.id) && (
                  <AppButton danger onClick={() => suspend(editing)}>
                    {t('parties.suspend')}
                  </AppButton>
                )}
            </Space>
          </div>
        ) : (
          <>
            <Segmented
              aria-label={t('parties.kind')}
              value={tab}
              onChange={(value) => setTab(value as KindTab)}
              options={[
                { value: 'all', label: t('parties.tabs.all') },
                { value: 'customer', label: t('parties.tabs.customers') },
                { value: 'supplier', label: t('parties.tabs.suppliers') },
              ]}
            />
            <div className="party-filters">
              <div ref={searchWrapRef}>
                <AppInput
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('parties.searchPlaceholder')}
                  prefix={<SearchOutlined />}
                  aria-label={t('parties.searchPlaceholder')}
                />
              </div>
              <AppSelect
                aria-label={t('parties.category')}
                placeholder={t('parties.allCategories')}
                value={categoryFilter}
                allowClear
                showSearch
                optionFilterProp="label"
                style={{ width: '100%' }}
                options={categoryOptions(tab === 'all' ? undefined : tab)}
                onChange={(value) => setCategoryFilter(value)}
              />
              <AppSelect
                aria-label={t('parties.currency')}
                placeholder={t('parties.allCurrencies')}
                value={currencyFilter}
                allowClear
                style={{ width: '100%' }}
                options={partyCurrencies.map((currency) => ({
                  value: currency,
                  label: currency,
                }))}
                onChange={(value) => setCurrencyFilter(value)}
              />
              <AppSelect
                aria-label={t('journal.status')}
                placeholder={t('journal.allStatuses')}
                value={statusFilter}
                allowClear
                style={{ width: '100%' }}
                options={(['active', 'suspended'] as PartyStatus[]).map((status) => ({
                  value: status,
                  label: t(`parties.statuses.${status}`),
                }))}
                onChange={(value) => setStatusFilter(value)}
              />
            </div>
            <div className="party-summary">
              {t('parties.summary')}: {formatNumber(filtered.length)} ·{' '}
              {t('parties.tabs.customers')}: {formatNumber(summary.customers)} ·{' '}
              {t('parties.tabs.suppliers')}: {formatNumber(summary.suppliers)} ·{' '}
              {t('parties.balance')}: {formatNumber(summary.balance)}
            </div>
            <AppTable<Party>
              scroll={{ x: 1150 }}
              columns={tableColumns}
              dataSource={filtered}
              rowKey="id"
              locale={{ emptyText: t('parties.noParties') }}
              onRow={(party) => ({
                'data-party-row': party.id,
                tabIndex: 0,
                'aria-label': `${party.code} ${nameOf(party)}`,
                onClick: () => {
                  setErrors([])
                  setAllowCodeEdit(false)
                  setEditing(structuredClone(party))
                },
                onKeyDown: (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    if ((event.target as HTMLElement).closest('button')) return
                    event.preventDefault()
                    setErrors([])
                    setAllowCodeEdit(false)
                    setEditing(structuredClone(party))
                  }
                },
              })}
            />
          </>
        )}
      </AppCard>

      <AppModal
        title={
          statementParty
            ? `${t('parties.statement')} — ${statementParty.code} ${nameOf(statementParty)}`
            : t('parties.statement')
        }
        open={statementParty !== undefined}
        onCancel={() => setStatementParty(undefined)}
        footer={
          <AppButton autoFocus onClick={() => setStatementParty(undefined)}>
            {t('common.cancel')}
          </AppButton>
        }
      >
        <AppTable
          size="small"
          pagination={false}
          rowKey="id"
          dataSource={statementLines}
          locale={{ emptyText: t('parties.noMovements') }}
          columns={[
            { title: t('invoices.date'), dataIndex: 'date' },
            { title: t('journal.description'), dataIndex: 'description' },
            { title: t('journal.reference'), dataIndex: 'reference' },
            {
              title: t('journal.columns.debit'),
              dataIndex: 'debit',
              align: 'end' as const,
              render: (value: number) => formatNumber(value),
            },
            {
              title: t('journal.columns.credit'),
              dataIndex: 'credit',
              align: 'end' as const,
              render: (value: number) => formatNumber(value),
            },
            {
              title: t('parties.balance'),
              dataIndex: 'balance',
              align: 'end' as const,
              render: (value: number) => formatNumber(value),
            },
          ]}
        />
        {statementParty && (
          <p className="party-summary">
            {t('journal.columns.debit')}:{' '}
            {formatNumber(statementLines.reduce((s, l) => s + l.debit, 0))} ·{' '}
            {t('journal.columns.credit')}:{' '}
            {formatNumber(statementLines.reduce((s, l) => s + l.credit, 0))} ·{' '}
            {t('parties.balance')}: {formatNumber(partyBalance(statementParty, invoices))}
          </p>
        )}
      </AppModal>
    </div>
  )
}

export default CustomersSuppliersPage
