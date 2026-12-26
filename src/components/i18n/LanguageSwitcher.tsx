// مبدّل لغة واضح في الشريط العلوي يعرض اللغات الثماني بأسمائها الأصلية
// الاختيار يُحفظ محليًا ويبدّل الاتجاه وترجمات الواجهة فورًا
import { GlobalOutlined } from '@ant-design/icons'
import { Select } from 'antd'
import { useTranslation } from 'react-i18next'

import { changeLanguage, getCurrentLanguage } from '../../i18n'
import { languageMeta, supportedLanguages } from '../../i18n/languages'
import type { SupportedLanguage } from '../../i18n/languages'

function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  // إعادة العرض عند تبديل اللغة تأتي من اشتراك useTranslation
  void i18n.language

  return (
    <Select<SupportedLanguage>
      aria-label={t('language.select')}
      value={getCurrentLanguage()}
      onChange={(language) => {
        void changeLanguage(language)
      }}
      suffix={<GlobalOutlined aria-hidden />}
      popupMatchSelectWidth={false}
      options={supportedLanguages.map((language) => ({
        value: language,
        label: languageMeta[language].nativeName,
      }))}
    />
  )
}

export default LanguageSwitcher
