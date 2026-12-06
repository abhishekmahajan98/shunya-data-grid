import { themeDark, themeLight } from '@shunya/table'

const fontFamily = '"Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif'

export const siteLight = themeLight.withParams({
  fontFamily,
  fontSize: 15,
  headerFontSize: 13,
  accentColor: '#e09400',
  borderRadius: 10,
})

export const siteDark = themeDark.withParams({
  fontFamily,
  fontSize: 15,
  headerFontSize: 13,
  accentColor: '#f2a516',
  borderRadius: 10,
})
