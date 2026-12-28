// شريط تبويبات الصفحات المفتوحة أعلى منطقة المحتوى
// كل صفحة بعنوانها وأيقونتها وزر إغلاق ×، والرئيسية ثابتة لا تُغلق،
// والشريط قابل للتمرير أفقيًا على الهاتف
import { Button } from 'antd'
import { CloseOutlined, DashboardOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

import { moduleIcons, shortcutIcons } from '../icons'
import { HOME_PATH } from '../tabs'
import './PageTabs.css'

interface PageTabsProps {
  paths: string[]
  activePath: string
  onSelect: (path: string) => void
  onClose: (path: string) => void
}

function tabTitle(path: string, t: (key: string) => string): string {
  if (path === HOME_PATH) return t('nav.home')
  const moduleMatch = path.match(/^\/modules\/([^/]+)$/)
  if (moduleMatch) return t(`modules.${moduleMatch[1]}.title`)
  const shortcutMatch = path.match(/^\/shortcuts\/([^/]+)$/)
  if (shortcutMatch) return t(`home.shortcuts.${shortcutMatch[1]}`)
  return path
}

function tabIcon(path: string) {
  if (path === HOME_PATH) return <DashboardOutlined />
  const moduleMatch = path.match(/^\/modules\/([^/]+)$/)
  if (moduleMatch) return moduleIcons[moduleMatch[1]]
  const shortcutMatch = path.match(/^\/shortcuts\/([^/]+)$/)
  if (shortcutMatch) return shortcutIcons[shortcutMatch[1]]
  return undefined
}

function PageTabs({ paths, activePath, onSelect, onClose }: PageTabsProps) {
  const { t } = useTranslation()
  return (
    <div className="page-tabs" role="tablist" aria-label={t('tabs.openPages')}>
      {paths.map((path) => {
        const title = tabTitle(path, t)
        const active = path === activePath
        return (
          <div
            key={path}
            role="tab"
            aria-selected={active}
            className={active ? 'page-tab page-tab-active' : 'page-tab'}
          >
            <button
              type="button"
              className="page-tab-open"
              onClick={() => onSelect(path)}
            >
              <span className="page-tab-icon">{tabIcon(path)}</span>
              <span className="page-tab-title">{title}</span>
            </button>
            {path !== HOME_PATH && (
              <Button
                type="text"
                size="small"
                className="page-tab-close"
                aria-label={`${t('tabs.closeTab')}: ${title}`}
                icon={<CloseOutlined />}
                onClick={() => onClose(path)}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default PageTabs
