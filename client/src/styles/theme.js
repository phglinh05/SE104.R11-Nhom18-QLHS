// Ant Design derives its palette and control sizes from concrete colors and numbers.
// Keep these values aligned with tokens.css.
const color = {
  navy: '#102a46',
  navyHover: '#1c4268',
  gold: '#d8b56d',
  lightNavy: '#e8eff6',
  background: '#f5f6f8',
  surface: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  body: '#334155',
  secondary: '#64748b',
  placeholder: '#94a3b8',
  success: '#15803d',
  warning: '#b45309',
  error: '#dc2626',
  information: '#2563eb',
}

const fontSize = 14
const lineHeight = 1.5
const cardHeadingSize = 16
const cardPadding = 24
const focusWidth = 2
const defaultRadius = 4
const controlRadius = {
  borderRadiusSM: defaultRadius,
  borderRadius: defaultRadius,
  borderRadiusLG: defaultRadius,
}
const inputFocus = {
  ...controlRadius,
  activeBorderColor: color.navy,
  activeShadow: 'none',
  errorActiveShadow: 'none',
  warningActiveShadow: 'none',
}

/** @type {import('antd').ThemeConfig} */
export const appTheme = {
  token: {
    colorPrimary: color.navy,
    colorPrimaryHover: color.navyHover,
    colorPrimaryActive: color.navyHover,
    colorPrimaryBg: color.lightNavy,
    colorPrimaryBorder: color.information,
    colorLink: color.information,
    colorLinkHover: color.navyHover,
    colorLinkActive: color.navy,
    colorInfo: color.information,
    colorSuccess: color.success,
    colorWarning: color.warning,
    colorError: color.error,
    colorBgBase: color.surface,
    colorBgContainer: color.surface,
    colorBgElevated: color.surface,
    colorBgLayout: color.background,
    colorTextBase: color.text,
    colorText: color.body,
    colorTextHeading: color.text,
    colorTextSecondary: color.secondary,
    colorTextPlaceholder: color.placeholder,
    colorTextDisabled: color.placeholder,
    colorBorder: color.border,
    colorBorderSecondary: color.border,
    colorSplit: color.border,
    controlItemBgActive: color.lightNavy,
    fontFamily: "'Source Sans 3', sans-serif",
    fontSize,
    fontSizeSM: 12,
    fontSizeLG: 16,
    lineHeight,
    fontWeightStrong: 600,
    borderRadiusSM: 2,
    borderRadius: defaultRadius,
    borderRadiusLG: 6,
    controlHeight: 40,
    boxShadow: 'var(--shadow-overlay)',
    boxShadowSecondary: 'var(--shadow-overlay)',
    boxShadowTertiary: 'var(--shadow-surface)',
    lineWidthFocus: focusWidth,
    controlOutlineWidth: focusWidth,
    controlOutline: color.information,
  },
  components: {
    Button: {
      ...controlRadius,
      fontWeight: 500,
      defaultShadow: 'none',
      primaryShadow: 'none',
      dangerShadow: 'none',
    },
    Input: inputFocus,
    InputNumber: inputFocus,
    Select: { ...controlRadius, activeBorderColor: color.navy, activeOutlineColor: 'transparent' },
    DatePicker: inputFocus,
    Dropdown: {
      borderRadiusLG: defaultRadius,
    },
    Form: {
      labelColor: color.text,
      labelRequiredMarkColor: color.error,
      itemMarginBottom: 24,
      verticalLabelPadding: '0 0 8px',
    },
    Table: {
      headerBorderRadius: defaultRadius,
      headerBg: color.background,
      headerColor: color.text,
      rowHoverBg: color.background,
      rowSelectedBg: color.lightNavy,
      borderColor: color.border,
      cellPaddingInline: 16,
      // A single line of text plus padding and the bottom border totals 48px.
      cellPaddingBlock: (48 - fontSize * lineHeight - 1) / 2,
    },
    Card: {
      borderRadiusLG: defaultRadius,
      headerFontSize: cardHeadingSize,
      headerPadding: cardPadding,
      bodyPadding: cardPadding,
    },
    Modal: {
      titleFontSize: cardHeadingSize,
      contentPadding: cardPadding,
    },
    Menu: {
      collapsedWidth: 72,
      itemBorderRadius: defaultRadius,
      subMenuItemBorderRadius: defaultRadius,
      darkItemBg: color.navy,
      darkSubMenuItemBg: color.navy,
      darkItemColor: color.surface,
      darkItemHoverBg: color.navyHover,
      darkItemSelectedBg: color.navyHover,
      darkItemSelectedColor: color.gold,
    },
    Layout: {
      bodyBg: color.background,
      headerBg: color.surface,
      headerHeight: 64,
      headerPadding: '0 24px',
      headerColor: color.text,
      siderBg: color.navy,
    },
    Tabs: {
      inkBarColor: color.navy,
      itemSelectedColor: color.navy,
      itemHoverColor: color.navyHover,
    },
    Tag: {
      defaultBg: color.lightNavy,
      defaultColor: color.navy,
    },
    Typography: {
      fontSizeHeading1: 26,
      fontSizeHeading2: 20,
      fontSizeHeading3: cardHeadingSize,
      lineHeightHeading1: 1.25,
      lineHeightHeading2: 1.25,
      lineHeightHeading3: 1.25,
    },
  },
}
