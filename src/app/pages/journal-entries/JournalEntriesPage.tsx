// شاشة القيود اليومية: قائمة قيود وملفات مستمرة ومحرر قيد متوازن
// واجهات تفاعلية فقط ببيانات وهمية معزولة حتى ربط المحرك المحاسبي
import { useEffect, useMemo, useState } from 'react'
import {
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons'
import { Checkbox, Dropdown, Modal, Segmented, Space, Tag, message } from 'antd'
import { useTranslation } from 'react-i18next'

import AppButton from '../../../components/ui/AppButton'
import AppCard from '../../../components/ui/AppCard'
import AppInput from '../../../components/forms/AppInput'
import AppModal from '../../../components/feedback/AppModal'
import AppSelect from '../../../components/forms/AppSelect'
import AppTable from '../../../components/data-display/AppTable'
import type { AppTableColumns } from '../../../components/data-display/AppTable'
import { favoritesStore } from '../../favorites'
import { currentContext } from '../../modules'
import { formatNumber } from '../../../i18n/format'
import EntryEditor from './EntryEditor'
import { accountLabel, displayText, fileTitle } from './journal.helpers'
import { chartAccounts, journalParties } from './journal.mock'
import {
  JOURNAL_DATA_EVENT,
  loadJournalData,
  resetJournalData,
  saveJournalData,
} from './journal.storage'
import { loadInvoices } from '../invoices/invoice.storage'
import { syncInvoiceMovements } from '../invoices/invoice.bridge'
import {
  loadColumnPreferences,
  saveColumnPreferences,
} from './journal.columns'
import type { ColumnPreference } from './journal.columns'
import {
  copyEntry,
  correctiveEntry,
  draftBlockingErrors,
  entriesToCsv,
  entryTotals,
  fileMovements,
  fileTotals,
  movementOutsidePeriod,
  isEmptyLine,
  newEntry,
  nextId,
  padEntryLines,
  reverseEntry,
  searchEntries,
  searchFiles,
  validFilePeriod,
  stripEmptyLines,
  validateEntry,
  withAudit,
} from './journal.service'
import type { ValidationError } from './journal.service'
import type {
  FileMovement,
  JournalEntry,
  JournalEntryStatus,
  JournalEntryType,
  JournalFile,
  JournalPartyType,
  JournalPermissions,
} from './journal.types'
import './JournalEntriesPage.css'

type ViewTab = 'entries' | 'files'

function JournalEntriesPage() {
  const { t } = useTranslation()
  // حفظ تجريبي محلي: الملفات والقيود المدخلة تبقى بعد الإغلاق والرجوع
  const [initialData] = useState(loadJournalData)
  const [entries, setEntries] = useState<JournalEntry[]>(initialData.entries)
  const [files, setFiles] = useState<JournalFile[]>(initialData.files)
  const [movements, setMovements] = useState<FileMovement[]>(
    initialData.movements,
  )
  useEffect(() => {
    saveJournalData({ files, entries, movements })
  }, [files, entries, movements])
  // حركات الفواتير المرتبطة بملف تظهر هنا: مزامنة عند الفتح،
  // والتقاط أي حفظ فاتورة لاحق والشاشة مفتوحة في تبويبها
  useEffect(() => {
    syncInvoiceMovements(loadInvoices())
    const onJournalData = () => {
      const loaded = loadJournalData()
      setMovements((prev) =>
        JSON.stringify(prev) === JSON.stringify(loaded.movements)
          ? prev
          : loaded.movements,
      )
      setFiles((prev) =>
        JSON.stringify(prev) === JSON.stringify(loaded.files)
          ? prev
          : loaded.files,
      )
    }
    window.addEventListener(JOURNAL_DATA_EVENT, onJournalData)
    return () => window.removeEventListener(JOURNAL_DATA_EVENT, onJournalData)
  }, [])
  const [tab, setTab] = useState<ViewTab>('entries')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<JournalEntryStatus | undefined>()
  const [typeFilter, setTypeFilter] = useState<JournalEntryType | undefined>()
  const [fileFilter, setFileFilter] = useState<string | undefined>()
  const [selectedFileId, setSelectedFileId] = useState<string | undefined>()
  const [editing, setEditing] = useState<JournalEntry | undefined>()
  const [errors, setErrors] = useState<ValidationError[]>([])
  const [columns, setColumns] = useState<ColumnPreference[]>(loadColumnPreferences)
  const [permissions, setPermissions] = useState<JournalPermissions>({
    editNumber: true,
    cancel: true,
    post: true,
  })
  const [printEntry, setPrintEntry] = useState<JournalEntry | undefined>()
  const [permissionsOpen, setPermissionsOpen] = useState(false)
  const [newFileOpen, setNewFileOpen] = useState(false)
  const [editingFileId, setEditingFileId] = useState<string | undefined>()
  const [newFileTitle, setNewFileTitle] = useState('')
  const [newFilePartyType, setNewFilePartyType] = useState<JournalPartyType>('general')
  const [newFilePartyId, setNewFilePartyId] = useState<string | undefined>()
  const [newFilePeriodFrom, setNewFilePeriodFrom] = useState('')
  const [newFilePeriodTo, setNewFilePeriodTo] = useState('')
  const [newFileAccountId, setNewFileAccountId] = useState<string | undefined>()
  const [fileFormError, setFileFormError] = useState('')
  const [fileQuery, setFileQuery] = useState('')
  const [isFavorite, setIsFavorite] = useState(() =>
    favoritesStore.isFavorite(currentContext.userId, 'journalEntries'),
  )
  const [messageApi, messageContext] = message.useMessage()

  const ctx = useMemo(
    () => ({
      fileTitle: (file: JournalFile) => fileTitle(t, file),
      accountLabel: (id: string) => accountLabel(t, id),
      text: (value: string) => displayText(t, value),
    }),
    [t],
  )

  const partyLabel = (file: JournalFile) => {
    if (file.partyType === 'account' && file.partyId) {
      return accountLabel(t, file.partyId)
    }
    const party = journalParties.find((p) => p.id === file.partyId)
    return party ? t(party.nameKey) : ''
  }

  const filteredFiles = useMemo(
    () => searchFiles(files, fileQuery, { ...ctx, partyLabel }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [files, fileQuery, ctx, t],
  )

  const filtered = useMemo(() => {
    let result = searchEntries(entries, files, query, ctx)
    if (statusFilter) result = result.filter((e) => e.status === statusFilter)
    if (typeFilter) result = result.filter((e) => e.type === typeFilter)
    if (fileFilter) result = result.filter((e) => e.fileId === fileFilter)
    if (selectedFileId) result = result.filter((e) => e.fileId === selectedFileId)
    return result
  }, [entries, files, query, ctx, statusFilter, typeFilter, fileFilter, selectedFileId])

  const summary = useMemo(
    () => entryTotals({ lines: filtered.flatMap((e) => e.lines) }),
    [filtered],
  )

  const upsert = (entry: JournalEntry) =>
    setEntries((prev) =>
      prev.some((e) => e.id === entry.id)
        ? prev.map((e) => (e.id === entry.id ? entry : e))
        : [entry, ...prev],
    )

  const openNew = (fileId?: string) => {
    setErrors([])
    // ربط القيد الجديد بملف اختياري من القائمة المنسدلة في المحرر
    setEditing(newEntry(entries, fileId ?? selectedFileId))
  }

  const openExisting = (entry: JournalEntry) => {
    setErrors([])
    // المسودة تُفتح بأسطرها المحفوظة، والمرحّل كما هو للقراءة
    const clone = structuredClone(entry)
    setEditing(entry.status === 'draft' ? padEntryLines(clone) : clone)
  }

  const saveDraft = () => {
    if (!editing) return
    const validation = validateEntry(editing, entries, false)
    const blocking = draftBlockingErrors(validation)
    if (blocking.length) {
      setErrors(blocking)
      return
    }
    // تُحفظ الأسطر الممتلئة فقط ويبقى المحرر عليها
    const saved = withAudit(
      { ...stripEmptyLines(editing), status: 'draft' },
      'updated',
    )
    upsert(saved)
    setEditing(padEntryLines(saved))
    setErrors(validation)
    messageApi.success(t('journal.savedDraft'))
  }

  const post = () => {
    if (!editing) return
    if (!permissions.post) {
      messageApi.warning(t('journal.noPermission'))
      return
    }
    const validation = validateEntry(editing, entries, true)
    if (validation.length) {
      // منع ترحيل القيد غير المتوازن أو الناقص مع إظهار الأسباب
      setErrors(validation)
      return
    }
    const posted = withAudit(
      { ...stripEmptyLines(editing), status: 'posted' },
      'posted',
    )
    upsert(posted)
    setEditing(posted)
    setErrors([])
    messageApi.success(t('journal.postedOk'))
  }

  const cancelEntry = (entry: JournalEntry) => {
    if (!permissions.cancel) {
      messageApi.warning(t('journal.noPermission'))
      return
    }
    Modal.confirm({
      title: t('journal.cancelConfirmTitle'),
      content: t('journal.cancelConfirmBody'),
      okText: t('journal.cancelEntry'),
      okButtonProps: { danger: true },
      cancelText: t('common.cancel'),
      onOk: () => {
        const cancelled = withAudit(
          { ...stripEmptyLines(entry), status: 'cancelled' },
          'cancelled',
        )
        upsert(cancelled)
        if (editing?.id === entry.id) setEditing(cancelled)
      },
    })
  }

  const derive = (entry: JournalEntry, kind: 'copy' | 'reverse' | 'corrective') => {
    const derived =
      kind === 'copy'
        ? copyEntry(entry, entries)
        : kind === 'reverse'
          ? reverseEntry(entry, entries)
          : correctiveEntry(entry, entries)
    // المشتق يُحفظ بأسطره الممتلئة فقط ويُفتح في المحرر عليها
    upsert(stripEmptyLines(derived))
    setErrors([])
    setEditing(derived)
  }

  const exportCsv = () => {
    const csv = entriesToCsv(filtered, (entry) => {
      const totals = entryTotals(entry)
      const file = files.find((f) => f.id === entry.fileId)
      return {
        [t('journal.number')]: entry.number,
        [t('journal.date')]: entry.date,
        [t('journal.type')]: t(`journal.types.${entry.type}`),
        [t('journal.file')]: file ? fileTitle(t, file) : '',
        [t('journal.description')]: displayText(t, entry.description),
        [t('journal.reference')]: entry.reference,
        [t('journal.totalDebit')]: String(totals.debit),
        [t('journal.totalCredit')]: String(totals.credit),
        [t('journal.status')]: t(`journal.statuses.${entry.status}`),
      }
    })
    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'journal-entries.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const monthPeriod = () => {
    const now = new Date()
    const from = new Date(now.getFullYear(), now.getMonth(), 1)
    const to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    const iso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { from: iso(from), to: iso(to) }
  }

  const openNewFile = () => {
    const period = monthPeriod()
    setEditingFileId(undefined)
    setNewFileTitle('')
    setNewFilePartyType('general')
    setNewFilePartyId(undefined)
    setNewFilePeriodFrom(period.from)
    setNewFilePeriodTo(period.to)
    setNewFileAccountId(undefined)
    setFileFormError('')
    setNewFileOpen(true)
  }

  const openEditFile = (file: JournalFile) => {
    setEditingFileId(file.id)
    setNewFileTitle(file.title ?? '')
    setNewFilePartyType(file.partyType)
    setNewFilePartyId(file.partyId)
    setNewFilePeriodFrom(file.periodFrom ?? monthPeriod().from)
    setNewFilePeriodTo(file.periodTo ?? monthPeriod().to)
    setNewFileAccountId(file.accountId)
    setFileFormError('')
    setNewFileOpen(true)
  }

  const saveFile = () => {
    if (!validFilePeriod(newFilePeriodFrom, newFilePeriodTo)) {
      setFileFormError(t('journal.periodInvalid'))
      return
    }
    if (!newFileAccountId) {
      setFileFormError(t('journal.accountRequired'))
      return
    }
    if (editingFileId) {
      setFiles((prev) =>
        prev.map((file) =>
          file.id === editingFileId
            ? {
                ...file,
                title: newFileTitle.trim() || file.title,
                titleKey: newFileTitle.trim() ? undefined : file.titleKey,
                partyType: newFilePartyType,
                partyId: newFilePartyId,
                periodFrom: newFilePeriodFrom,
                periodTo: newFilePeriodTo,
                accountId: newFileAccountId,
              }
            : file,
        ),
      )
      setSelectedFileId(editingFileId)
    } else {
      const maxCode = files.reduce(
        (acc, f) => Math.max(acc, Number(f.code.replace(/\D/g, '')) || 0),
        0,
      )
      const file: JournalFile = {
        id: nextId('file'),
        code: `F-${String(maxCode + 1).padStart(3, '0')}`,
        title: newFileTitle.trim() || undefined,
        titleKey: newFileTitle.trim() ? undefined : 'journal.files.general',
        partyType: newFilePartyType,
        partyId: newFilePartyId,
        periodFrom: newFilePeriodFrom,
        periodTo: newFilePeriodTo,
        accountId: newFileAccountId,
        createdAt: new Date().toISOString().slice(0, 10),
      }
      setFiles((prev) => [...prev, file])
      setSelectedFileId(file.id)
    }
    setNewFileOpen(false)
    setTab('files')
  }

  const resetDemo = () => {
    Modal.confirm({
      title: t('journal.resetDemoConfirmTitle'),
      content: t('journal.resetDemoConfirmBody'),
      okText: t('journal.resetDemo'),
      okButtonProps: { danger: true },
      cancelText: t('common.cancel'),
      onOk: () => {
        const data = resetJournalData()
        setFiles(data.files)
        setEntries(data.entries)
        setMovements(data.movements)
        setSelectedFileId(undefined)
        setEditing(undefined)
      },
    })
  }

  const statusTag = (status: JournalEntryStatus) => (
    <Tag color={status === 'posted' ? 'green' : status === 'cancelled' ? 'red' : 'gold'}>
      {t(`journal.statuses.${status}`)}
    </Tag>
  )

  const entryColumns: AppTableColumns<JournalEntry> = [
    { title: t('journal.number'), dataIndex: 'number', key: 'number' },
    { title: t('journal.date'), dataIndex: 'date', key: 'date' },
    {
      title: t('journal.type'),
      key: 'type',
      render: (_, entry) => t(`journal.types.${entry.type}`),
    },
    {
      title: t('journal.file'),
      key: 'file',
      render: (_, entry) => {
        const file = files.find((f) => f.id === entry.fileId)
        return file ? fileTitle(t, file) : '—'
      },
    },
    {
      title: t('journal.description'),
      key: 'description',
      render: (_, entry) => displayText(t, entry.description),
    },
    { title: t('journal.reference'), dataIndex: 'reference', key: 'reference' },
    {
      title: t('journal.totalDebit'),
      key: 'debit',
      render: (_, entry) => formatNumber(entryTotals(entry).debit),
    },
    {
      title: t('journal.totalCredit'),
      key: 'credit',
      render: (_, entry) => formatNumber(entryTotals(entry).credit),
    },
    {
      title: t('journal.status'),
      key: 'status',
      render: (_, entry) => statusTag(entry.status),
    },
    {
      title: t('journal.actions'),
      key: 'actions',
      fixed: 'right',
      render: (_, entry) => (
        <Dropdown
          menu={{
            items: [
              { key: 'open', label: entry.status === 'draft' ? t('journal.editDraft') : t('journal.open') },
              { key: 'copy', label: t('journal.copy') },
              ...(entry.status === 'posted'
                ? [
                    { key: 'reverse', label: t('journal.reverse') },
                    { key: 'corrective', label: t('journal.corrective') },
                  ]
                : []),
              { key: 'print', label: t('journal.printPreview') },
              ...(entry.status !== 'cancelled'
                ? [{ key: 'cancel', label: t('journal.cancelEntry'), danger: true }]
                : []),
            ],
            onClick: ({ key, domEvent }) => {
              domEvent.stopPropagation()
              if (key === 'open') openExisting(entry)
              if (key === 'copy') derive(entry, 'copy')
              if (key === 'reverse') derive(entry, 'reverse')
              if (key === 'corrective') derive(entry, 'corrective')
              if (key === 'print') setPrintEntry(entry)
              if (key === 'cancel') cancelEntry(entry)
            },
          }}
        >
          <AppButton
            type="text"
            aria-label={t('journal.actions')}
            icon={<MoreOutlined />}
            onClick={(e) => e.stopPropagation()}
          />
        </Dropdown>
      ),
    },
  ]

  const fileColumns: AppTableColumns<JournalFile> = [
    { title: t('journal.fileCode'), dataIndex: 'code', key: 'code', width: 80 },
    {
      title: t('journal.fileTitle'),
      key: 'title',
      render: (_, file) => fileTitle(t, file),
    },
    {
      title: t('journal.party'),
      key: 'party',
      render: (_, file) => partyLabel(file) || '—',
    },
    {
      title: t('journal.filePeriod'),
      key: 'period',
      render: (_, file) =>
        file.periodFrom && file.periodTo
          ? `${file.periodFrom} ← ${file.periodTo}`
          : '—',
    },
    {
      title: t('journal.linkedAccount'),
      key: 'account',
      render: (_, file) =>
        file.accountId ? accountLabel(t, file.accountId) : '—',
    },
    {
      title: t('journal.movementsCount'),
      key: 'count',
      render: (_, file) =>
        formatNumber(fileMovements(entries, movements, file.id).length),
    },
    {
      title: t('journal.totalDebit'),
      key: 'debit',
      render: (_, file) => formatNumber(fileTotals(entries, file.id, movements).debit),
    },
    {
      title: t('journal.totalCredit'),
      key: 'credit',
      render: (_, file) => formatNumber(fileTotals(entries, file.id, movements).credit),
    },
    {
      title: t('journal.lastActivity'),
      key: 'last',
      render: (_, file) =>
        fileMovements(entries, movements, file.id).map((m) => m.date).sort().at(-1) ??
        '—',
    },
    {
      title: t('journal.actions'),
      key: 'actions',
      width: 230,
      render: (_, file) => (
        <Space wrap>
          <AppButton size="small" onClick={() => setSelectedFileId(file.id)}>
            {t('journal.open')}
          </AppButton>
          <AppButton size="small" onClick={() => openEditFile(file)}>
            {t('journal.editFile')}
          </AppButton>
          <AppButton size="small" type="primary" ghost onClick={() => openNew(file.id)}>
            {t('journal.addToFile')}
          </AppButton>
        </Space>
      ),
    },
  ]

  const selectedFile = files.find((f) => f.id === selectedFileId)
  const selectedHistory = selectedFile
    ? fileMovements(entries, movements, selectedFile.id)
    : []

  if (editing) {
    return (
      <>
        {messageContext}
        <EntryEditor
          entry={editing}
          files={files}
          permissions={permissions}
          columns={columns}
          onColumnsChange={(next) => {
            setColumns(next)
            saveColumnPreferences(next)
          }}
          errors={errors}
          onChange={setEditing}
          onBack={() => setEditing(undefined)}
          onSaveDraft={saveDraft}
          onPost={post}
          onCancelEntry={() => cancelEntry(editing)}
          onCopy={() => derive(editing, 'copy')}
          onReverse={() => derive(editing, 'reverse')}
          onCorrective={() => derive(editing, 'corrective')}
          onPrint={() => setPrintEntry(editing)}
        />
        <PrintPreview
          entry={printEntry}
          files={files}
          onClose={() => setPrintEntry(undefined)}
        />
      </>
    )
  }

  return (
    <div className="journal-page">
      {messageContext}
      <AppModal
        title={t('journal.permissions')}
        open={permissionsOpen}
        onCancel={() => setPermissionsOpen(false)}
        footer={
          <AppButton autoFocus onClick={() => setPermissionsOpen(false)}>
            {t('common.confirm')}
          </AppButton>
        }
      >
        <Space direction="vertical">
          <Checkbox
            checked={permissions.editNumber}
            onChange={(e) =>
              setPermissions({ ...permissions, editNumber: e.target.checked })
            }
          >
            {t('journal.permEditNumber')}
          </Checkbox>
          <Checkbox
            checked={permissions.post}
            onChange={(e) =>
              setPermissions({ ...permissions, post: e.target.checked })
            }
          >
            {t('journal.permPost')}
          </Checkbox>
          <Checkbox
            checked={permissions.cancel}
            onChange={(e) =>
              setPermissions({ ...permissions, cancel: e.target.checked })
            }
          >
            {t('journal.permCancel')}
          </Checkbox>
        </Space>
      </AppModal>
      <AppCard
        title={
          <Space>
            <span>{t('journal.title')}</span>
            <AppButton
              type="text"
              aria-label={isFavorite ? t('home.removeFavorite') : t('home.addFavorite')}
              aria-pressed={isFavorite}
              icon={isFavorite ? <StarFilled /> : <StarOutlined />}
              onClick={() => {
                favoritesStore.toggle(currentContext.userId, 'journalEntries')
                setIsFavorite(!isFavorite)
              }}
            />
          </Space>
        }
        extra={
          <Space wrap>
            {/* الإجراءات الثانوية مجمعة في قائمة واحدة حتى تبقى الشاشة نظيفة */}
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  {
                    key: 'permissions',
                    label: t('journal.permissions'),
                    onClick: () => setPermissionsOpen(true),
                  },
                  {
                    key: 'export',
                    label: t('journal.export'),
                    onClick: exportCsv,
                  },
                  {
                    key: 'reset',
                    label: t('journal.resetDemo'),
                    onClick: resetDemo,
                  },
                ],
              }}
            >
              <AppButton>{t('journal.actions')}</AppButton>
            </Dropdown>
            <AppButton onClick={openNewFile}>{t('journal.newFile')}</AppButton>
            <AppButton type="primary" icon={<PlusOutlined />} onClick={() => openNew()}>
              {t('journal.newEntry')}
            </AppButton>
          </Space>
        }
      >
        <Segmented
          value={tab}
          options={[
            { value: 'entries', label: t('journal.entriesTab') },
            { value: 'files', label: t('journal.filesTab') },
          ]}
          onChange={(value) => setTab(value as ViewTab)}
        />

        {tab === 'entries' && (
          <>
            <div className="journal-filters">
              <AppInput
                prefix={<SearchOutlined />}
                placeholder={t('journal.searchPlaceholder')}
                value={query}
                allowClear
                onChange={(e) => setQuery(e.target.value)}
              />
              <AppSelect
                placeholder={t('journal.allStatuses')}
                value={statusFilter}
                options={(['draft', 'posted', 'cancelled'] as const).map((s) => ({
                  value: s,
                  label: t(`journal.statuses.${s}`),
                }))}
                onChange={(v) => setStatusFilter(v as JournalEntryStatus | undefined)}
              />
              <AppSelect
                placeholder={t('journal.allTypes')}
                value={typeFilter}
                options={(['daily', 'opening', 'adjustment', 'reversal'] as const).map(
                  (type) => ({ value: type, label: t(`journal.types.${type}`) }),
                )}
                onChange={(v) => setTypeFilter(v as JournalEntryType | undefined)}
              />
              <AppSelect
                placeholder={t('journal.allFiles')}
                value={fileFilter}
                options={files.map((f) => ({
                  value: f.id,
                  label: `${f.code} — ${fileTitle(t, f)}`,
                }))}
                onChange={(v) => setFileFilter(v as string | undefined)}
              />
            </div>
            <Space wrap className="journal-summary">
              <span>{t('journal.summary')}:</span>
              <Tag>
                {t('journal.totalDebit')}: {formatNumber(summary.debit)}
              </Tag>
              <Tag>
                {t('journal.totalCredit')}: {formatNumber(summary.credit)}
              </Tag>
              <Tag color={summary.difference === 0 ? 'green' : 'red'}>
                {t('journal.difference')}: {formatNumber(summary.difference)}
              </Tag>
              {selectedFile && (
                <Tag
                  closable
                  onClose={() => setSelectedFileId(undefined)}
                  color="blue"
                >
                  {fileTitle(t, selectedFile)}
                </Tag>
              )}
            </Space>
            <AppTable<JournalEntry>
              columns={entryColumns}
              dataSource={filtered}
              locale={{ emptyText: t('journal.noEntries') }}
              onRow={(entry) => ({ onClick: () => openExisting(entry) })}
            />
          </>
        )}

        {tab === 'files' && (
          <>
            <div className="journal-filters">
              <AppInput
                prefix={<SearchOutlined />}
                placeholder={t('journal.searchFilesPlaceholder')}
                value={fileQuery}
                allowClear
                onChange={(e) => setFileQuery(e.target.value)}
              />
            </div>
            <AppTable<JournalFile>
              columns={fileColumns}
              dataSource={filteredFiles}
              onRow={(file) => ({ onClick: () => setSelectedFileId(file.id) })}
            />
            {selectedFile && (
              <AppCard
                size="small"
                title={`${t('journal.fileHistory')} — ${selectedFile.code} ${fileTitle(t, selectedFile)}`}
                extra={
                  <Space wrap>
                    <AppButton size="small" onClick={() => openEditFile(selectedFile)}>
                      {t('journal.editFile')}
                    </AppButton>
                    <AppButton
                      size="small"
                      type="primary"
                      onClick={() => openNew(selectedFile.id)}
                    >
                      {t('journal.addToFile')}
                    </AppButton>
                  </Space>
                }
              >
                <Space wrap className="journal-summary">
                  <Tag>
                    {t('journal.filePeriod')}: {selectedFile.periodFrom ?? '—'} ←{' '}
                    {selectedFile.periodTo ?? '—'}
                  </Tag>
                  <Tag>
                    {t('journal.linkedAccount')}:{' '}
                    {selectedFile.accountId
                      ? accountLabel(t, selectedFile.accountId)
                      : '—'}
                  </Tag>
                  {partyLabel(selectedFile) && (
                    <Tag>
                      {t('journal.party')}: {partyLabel(selectedFile)}
                    </Tag>
                  )}
                  <Tag>
                    {t('journal.totalDebit')}:{' '}
                    {formatNumber(
                      fileTotals(entries, selectedFile.id, movements).debit,
                    )}
                  </Tag>
                  <Tag>
                    {t('journal.totalCredit')}:{' '}
                    {formatNumber(
                      fileTotals(entries, selectedFile.id, movements).credit,
                    )}
                  </Tag>
                </Space>
                <div className="journal-table-wrap">
                  <table className="journal-lines-table">
                    <thead>
                      <tr>
                        <th>{t('journal.source')}</th>
                        <th>{t('journal.number')}</th>
                        <th>{t('journal.date')}</th>
                        <th>{t('journal.columns.account')}</th>
                        <th>{t('journal.columns.description')}</th>
                        <th>{t('journal.columns.debit')}</th>
                        <th>{t('journal.columns.credit')}</th>
                        <th>{t('journal.status')}</th>
                        <th>{t('journal.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedHistory.map((movement) => (
                        <tr key={movement.id}>
                          <td>
                            <Tag
                              color={
                                movement.sourceType === 'journal'
                                  ? 'blue'
                                  : 'purple'
                              }
                            >
                              {t(`journal.sourceTypes.${movement.sourceType}`)}
                            </Tag>
                          </td>
                          <td>{movement.sourceNumber}</td>
                          <td>
                            {movement.date}{' '}
                            {movementOutsidePeriod(selectedFile, movement.date) && (
                              <Tag color="orange">{t('journal.outsidePeriod')}</Tag>
                            )}
                          </td>
                          <td>
                            {movement.accountId
                              ? accountLabel(t, movement.accountId)
                              : '—'}
                          </td>
                          <td>{displayText(t, movement.description)}</td>
                          <td>{formatNumber(movement.debit)}</td>
                          <td>{formatNumber(movement.credit)}</td>
                          <td>{statusTag(movement.status)}</td>
                          <td>
                            {movement.entry ? (
                              <AppButton
                                size="small"
                                onClick={() => openExisting(movement.entry!)}
                              >
                                {movement.entry.status === 'draft'
                                  ? t('journal.editDraft')
                                  : t('journal.open')}
                              </AppButton>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </AppCard>
            )}
          </>
        )}
      </AppCard>

      <AppModal
        title={editingFileId ? t('journal.editFile') : t('journal.newFile')}
        open={newFileOpen}
        onCancel={() => setNewFileOpen(false)}
        onOk={saveFile}
        okText={editingFileId ? t('journal.saveFile') : t('journal.createFile')}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <label>
            {t('journal.fileTitle')}
            <AppInput
              value={newFileTitle}
              onChange={(e) => setNewFileTitle(e.target.value)}
            />
          </label>
          <Space wrap style={{ width: '100%' }}>
            <label>
              {t('journal.periodFrom')}
              <AppInput
                type="date"
                value={newFilePeriodFrom}
                onChange={(e) => setNewFilePeriodFrom(e.target.value)}
              />
            </label>
            <label>
              {t('journal.periodTo')}
              <AppInput
                type="date"
                value={newFilePeriodTo}
                onChange={(e) => setNewFilePeriodTo(e.target.value)}
              />
            </label>
          </Space>
          <label>
            {t('journal.linkedAccount')}
            <AppSelect
              value={newFileAccountId}
              style={{ width: '100%' }}
              placeholder={t('journal.selectLinkedAccount')}
              showSearch
              optionFilterProp="label"
              options={chartAccounts
                .filter((a) => a.postable)
                .map((a) => ({
                  value: a.id,
                  label: `${a.code} — ${t(a.nameKey)}`,
                }))}
              onChange={(v) => setNewFileAccountId(v as string | undefined)}
            />
          </label>
          <label>
            {t('journal.partyType')}
            <AppSelect
              value={newFilePartyType}
              style={{ width: '100%' }}
              options={(
                ['general', 'customer', 'supplier', 'representative', 'account', 'entity'] as const
              ).map((type) => ({ value: type, label: t(`journal.partyTypes.${type}`) }))}
              onChange={(v) => {
                setNewFilePartyType(v as JournalPartyType)
                setNewFilePartyId(undefined)
              }}
            />
          </label>
          {newFilePartyType !== 'general' && (
            <label>
              {t('journal.party')}
              <AppSelect
                value={newFilePartyId}
                style={{ width: '100%' }}
                placeholder={t('journal.optionalParty')}
                options={
                  newFilePartyType === 'account'
                    ? chartAccounts
                        .filter((a) => a.postable)
                        .map((a) => ({
                          value: a.id,
                          label: `${a.code} — ${t(a.nameKey)}`,
                        }))
                    : journalParties
                        .filter((p) => p.type === newFilePartyType)
                        .map((p) => ({ value: p.id, label: t(p.nameKey) }))
                }
                onChange={(v) => setNewFilePartyId(v as string | undefined)}
              />
            </label>
          )}
          {fileFormError && (
            <p role="alert" className="journal-form-error">
              {fileFormError}
            </p>
          )}
        </Space>
      </AppModal>

      <PrintPreview
        entry={printEntry}
        files={files}
        onClose={() => setPrintEntry(undefined)}
      />
    </div>
  )
}

// معاينة طباعة القيد؛ الطباعة الفعلية من المتصفح حتى ربط قوالب الطباعة
function PrintPreview({
  entry,
  files,
  onClose,
}: {
  entry?: JournalEntry
  files: JournalFile[]
  onClose: () => void
}) {
  const { t } = useTranslation()
  if (!entry) return null
  const totals = entryTotals(entry)
  const file = files.find((f) => f.id === entry.fileId)
  return (
    <AppModal
      title={`${t('journal.printPreview')} — ${entry.number}`}
      open
      width={820}
      onCancel={onClose}
      footer={
        <Space>
          <AppButton onClick={onClose}>{t('common.cancel')}</AppButton>
          <AppButton
            type="primary"
            onClick={() => {
              document.body.classList.add('journal-printing')
              window.print()
              document.body.classList.remove('journal-printing')
            }}
          >
            {t('journal.print')}
          </AppButton>
        </Space>
      }
    >
      <div className="journal-print-area">
        <h3>
          {t('journal.title')} — {entry.number}
        </h3>
        <p>
          {t('journal.date')}: {entry.date} · {t('journal.type')}:{' '}
          {t(`journal.types.${entry.type}`)} · {t('journal.status')}:{' '}
          {t(`journal.statuses.${entry.status}`)}
          {file && (
            <>
              {' '}
              · {t('journal.file')}: {fileTitle(t, file)}
            </>
          )}
        </p>
        <p>
          {t('journal.description')}: {displayText(t, entry.description)} ·{' '}
          {t('journal.reference')}: {entry.reference || '—'}
        </p>
        <table className="journal-lines-table">
          <thead>
            <tr>
              <th>{t('journal.columns.account')}</th>
              <th>{t('journal.columns.description')}</th>
              <th>{t('journal.columns.debit')}</th>
              <th>{t('journal.columns.credit')}</th>
            </tr>
          </thead>
          <tbody>
            {entry.lines.filter((line) => !isEmptyLine(line)).map((line) => (
              <tr key={line.id}>
                <td>{line.accountId ? accountLabel(t, line.accountId) : '—'}</td>
                <td>{displayText(t, line.description)}</td>
                <td>{formatNumber(line.debit)}</td>
                <td>{formatNumber(line.credit)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>
                {t('journal.difference')}: {formatNumber(totals.difference)}
              </td>
              <td>{formatNumber(totals.debit)}</td>
              <td>{formatNumber(totals.credit)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </AppModal>
  )
}

export default JournalEntriesPage
