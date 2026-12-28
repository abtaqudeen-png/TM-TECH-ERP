// بحث ظاهر في الشاشة الرئيسية: يكتب المحاسب كلمة فتظهر الشاشات المناسبة
// تحت مربع البحث مباشرة، بنفس منطق بحث Ctrl+K الموحد
import { useMemo, useRef, useState } from 'react'
import { Empty, Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { buildSearchItems, filterSearchItems } from '../../search'
import type { SearchItem } from '../../search'
import '../../KeyboardLayer.css'

function HomeSearch() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)

  const items = useMemo(() => buildSearchItems(t), [t])
  const results = useMemo(
    () => (query.trim() ? filterSearchItems(items, query) : []),
    [items, query],
  )
  const showResults = open && query.trim().length > 0

  const choose = (item: SearchItem | undefined) => {
    if (!item) return
    setOpen(false)
    setQuery('')
    navigate(item.path)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) =>
        Math.min(index + 1, Math.max(results.length - 1, 0)),
      )
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(results[activeIndex])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div
      className="home-search"
      ref={boxRef}
      onBlur={(event) => {
        if (!boxRef.current?.contains(event.relatedTarget as Node)) {
          setOpen(false)
        }
      }}
    >
      <Input
        size="large"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={t('keyboard.searchPlaceholder')}
        prefix={<SearchOutlined />}
        aria-label={t('keyboard.searchTitle')}
        aria-expanded={showResults}
        role="combobox"
        aria-controls="home-search-results"
      />
      {showResults && (
        <div className="home-search-results" id="home-search-results">
          {results.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={t('keyboard.searchEmpty')}
            />
          ) : (
            <ul className="keyboard-search-list" role="listbox">
              {results.map((item, index) => (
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
                    onClick={() => choose(item)}
                  >
                    <span>{item.title}</span>
                    <span className="keyboard-search-group">{item.group}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default HomeSearch
