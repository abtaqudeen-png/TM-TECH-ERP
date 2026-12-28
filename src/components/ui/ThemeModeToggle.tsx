// زر تبديل الوضع الفاتح والمظلم في الشريط العلوي بجانب مبدل اللغة
import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useTranslation } from 'react-i18next'

import { useThemeMode } from '../../app/theme-mode'

function ThemeModeToggle() {
  const { t } = useTranslation()
  const { mode, toggleMode } = useThemeMode()
  const isDark = mode === 'dark'

  return (
    <Button
      type="text"
      aria-label={isDark ? t('layout.switchToLight') : t('layout.switchToDark')}
      aria-pressed={isDark}
      icon={isDark ? <SunOutlined /> : <MoonOutlined />}
      onClick={toggleMode}
    />
  )
}

export default ThemeModeToggle
