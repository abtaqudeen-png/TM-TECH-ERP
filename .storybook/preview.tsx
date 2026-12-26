// إعدادات Storybook
import { definePreview } from '@storybook/react-vite'

// إعداد Ant Design والاتجاه العربي
import { ConfigProvider } from 'antd'
import { appTheme } from '../src/app/theme'
import arEG from 'antd/locale/ar_EG'
import { initI18n } from '../src/i18n'

// قصص المكونات بالعربية افتراضيًا كما كانت
void initI18n()

// تنسيقات Ant Design وخطوط وهوية النظام
import 'antd/dist/reset.css'
import '../src/index.css'

// إضافات إمكانية الوصول والتوثيق
import addonA11y from '@storybook/addon-a11y'
import addonDocs from '@storybook/addon-docs'

export default definePreview({
  addons: [addonA11y(), addonDocs()],

  // تطبيق الهوية البصرية على جميع القصص
  decorators: [
    (Story) => (
      <ConfigProvider direction="rtl" locale={arEG} theme={appTheme}>
        <div dir="rtl">
          <Story />
        </div>
      </ConfigProvider>
    ),
  ],

  parameters: {
    layout: 'padded',

    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
})