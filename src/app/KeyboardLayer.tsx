// طبقة العمل بالكيبورد: معالج عام واحد ونافذتا البحث والمساعدة
// طبقة سلوك فقط فوق المكونات والهوية الحاليتين، لا تغيير في الشكل؛
// كل الاختصارات من السجل المركزي، والمساعدة تتولد منه تلقائيًا.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Empty, Input, message } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import AppModal from '../components/feedback/AppModal'
import {
  isTypingTarget,
  keyboardShortcuts,
  matchKeyboardShortcut,
} from './keyboard-shortcuts'
import type { KeyboardShortcut } from './keyboard-shortcuts'
import {
  homeShortcuts,
  modulePath,
  shortcutPath,
  systemModules,
} from './modules'
import './KeyboardLayer.css'

interface SearchItem {
  id: string
  title: string
  group: string
  path: string
}

function KeyboardLayer() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [messageApi, messageContext] = message.useMessage()
  const [searchOpen, setSearchOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  // العنصر الذي كان مركزًا قبل فتح النافذة، ليعود إليه التركيز عند الإغلاق
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const restoreFocusRef = useRef(true)
  const anyModalOpen = searchOpen || helpOpen

  const searchItems = useMemo<SearchItem[]>(() => {
    const modules = systemModules
      .filter((m) => m.visible)
      .map((m) => ({
        id: `module:${m.id}`,
        title: t(`modules.${m.id}.title`),
        group: t('home.modules'),
        path: modulePath(m.id),
      }))
    const shortcuts = [...homeShortcuts]
      .sort((a, b) => a.order - b.order)
      .map((shortcut) => ({
        id: `shortcut:${shortcut.id}`,
        title: t(`home.shortcuts.${shortcut.id}`),
        group: t(`home.shortcutGroups.${shortcut.group}`),
        path: shortcutPath(shortcut.id),
      }))
    return [...modules, ...shortcuts]
  }, [t])

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase()
    if (!normalized) return searchItems
    return searchItems.filter((item) =>
      item.title.toLocaleLowerCase().includes(normalized),
    )
  }, [query, searchItems])

  const rememberFocus = () => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    restoreFocusRef.current = true
  }

  const restoreFocus = useCallback(() => {
    if (restoreFocusRef.current) {
      returnFocusRef.current?.focus()
    }
    returnFocusRef.current = null
  }, [])

  const openSearch = useCallback(() => {
    rememberFocus()
    setQuery('')
    setActiveIndex(0)
    setSearchOpen(true)
  }, [])

  const openHelp = useCallback(() => {
    rememberFocus()
    setHelpOpen(true)
  }, [])

  const runShortcut = useCallback(
    (shortcut: KeyboardShortcut) => {
      const { action } = shortcut
      if (action.type === 'shortcut') {
        navigate(shortcutPath(action.shortcutId))
      } else if (action.type === 'search') {
        openSearch()
      } else if (action.type === 'help') {
        openHelp()
      } else if (action.type === 'notice') {
        void messageApi.info(t(action.messageKey))
      } else if (action.type === 'fullscreen') {
        const toggle = document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
        toggle.catch(() => {
          void messageApi.info(t('keyboard.fullscreenUnavailable'))
        })
      }
    },
    [messageApi, navigate, openHelp, openSearch, t],
  )

  // المعالج العام الواحد: يحترم مواضع الكتابة، ويمنع سلوك المتصفح
  // الافتراضي داخل النظام فقط، ويصمت أثناء فتح نافذة إلا Esc
  // الذي تتولاه النافذة نفسها للإغلاق
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (anyModalOpen) return
      if (isTypingTarget(event.target)) return
      const shortcut = matchKeyboardShortcut(event)
      if (!shortcut) return
      event.preventDefault()
      runShortcut(shortcut)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [anyModalOpen, runShortcut])

  const chooseSearchItem = (item: SearchItem | undefined) => {
    if (!item) return
    // الانتقال لصفحة جديدة: لا نعيد التركيز لعنصر الصفحة السابقة
    restoreFocusRef.current = false
    setSearchOpen(false)
    navigate(item.path)
  }

  const onSearchKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) =>
        Math.min(index + 1, Math.max(filteredItems.length - 1, 0)),
      )
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      chooseSearchItem(filteredItems[activeIndex])
    }
    // Esc تتولاه النافذة للإغلاق وإعادة التركيز
  }

  return (
    <>
      {messageContext}

      {/* بحث شامل وانتقال سريع: الوحدات والاختصارات الخمسة والثلاثون */}
      <AppModal
        open={searchOpen}
        title={t('keyboard.searchTitle')}
        footer={null}
        width={560}
        onCancel={() => setSearchOpen(false)}
        afterClose={restoreFocus}
      >
        <Input
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={onSearchKeyDown}
          placeholder={t('keyboard.searchPlaceholder')}
          prefix={<SearchOutlined />}
          aria-label={t('keyboard.searchTitle')}
        />
        {filteredItems.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={t('keyboard.searchEmpty')}
          />
        ) : (
          <ul className="keyboard-search-list" role="listbox">
            {filteredItems.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  className={
                    index === activeIndex
                      ? 'keyboard-search-item keyboard-search-item-active'
                      : 'keyboard-search-item'
                  }
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => chooseSearchItem(item)}
                >
                  <span>{item.title}</span>
                  <span className="keyboard-search-group">{item.group}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </AppModal>

      {/* مساعدة الاختصارات متولدة من السجل المركزي نفسه */}
      <AppModal
        open={helpOpen}
        title={t('keyboard.helpTitle')}
        footer={null}
        width={560}
        onCancel={() => setHelpOpen(false)}
        afterClose={restoreFocus}
      >
        <ul className="keyboard-help-list">
          {keyboardShortcuts.map((shortcut) => (
            <li key={shortcut.id} className="keyboard-help-item">
              <span>{t(shortcut.descriptionKey)}</span>
              <kbd className="keyboard-key">{shortcut.displayKeys}</kbd>
            </li>
          ))}
        </ul>
      </AppModal>
    </>
  )
}

export default KeyboardLayer
