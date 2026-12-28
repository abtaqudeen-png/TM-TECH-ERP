import { theme } from 'antd'
import type { ThemeConfig } from 'antd'

import type { ThemeMode } from './theme-mode'

// رموز الهوية المشتركة بين الوضعين: اللون والخط ونصف القطر والارتفاع كما هي
const identityTokens: ThemeConfig['token'] = {
  colorPrimary: '#2563EB',
  fontFamily: 'var(--font-family-base)',
  borderRadius: 8,
  controlHeight: 40,
  // رموز حركة موحدة مع CSS: 120 و180 و240ms ومنحنيان دون ارتداد
  motionDurationFast: '0.12s',
  motionDurationMid: '0.18s',
  motionDurationSlow: '0.24s',
  motionEaseOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  motionEaseInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
}

// الوضع الفاتح الافتراضي كما هو الآن حرفيًا
export const appTheme: ThemeConfig = {
  token: identityTokens,
}

// الوضع المظلم مشتق من الهوية نفسها بخوارزمية Ant Design الداكنة
export const appDarkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...identityTokens,
    // أسطح داكنة من كحلي الهوية نفسه، مطابقة لمتغيرات CSS
    colorBgLayout: '#0B1220',
    colorBgContainer: '#111C30',
    colorBgElevated: '#16233A',
    colorBorder: '#24344F',
    colorBorderSecondary: '#1E2E49',
  },
}

export function themeForMode(mode: ThemeMode): ThemeConfig {
  return mode === 'dark' ? appDarkTheme : appTheme
}
