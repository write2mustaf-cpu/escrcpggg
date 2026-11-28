import ar from './ar.js'
import enUS from './en-US.js'
import arLocale from '$electron/resources/extra/common/locales/ar.json'
import enLocale from '$electron/resources/extra/common/locales/en-US.json'

const messages = {
  ar,
  'en-US': enUS,
}

const bundledLocales = {
  'ar': arLocale,
  'en-US': enLocale,
}

function interpolate(template, options = {}) {
  if (!template || typeof template !== 'string') {
    return template
  }

  return template.replace(/\{(\w+)\}/g, (match, key) => {
    const value = options?.[key]
    return value === undefined || value === null ? match : String(value)
  })
}

export function normalizeLanguage(language = '') {
  const value = String(language)

  if (value.startsWith('ar')) {
    return 'ar'
  }

  return 'en-US'
}

export function getUiMessage(key, language, options) {
  const locale = normalizeLanguage(language)
  const value = messages[locale]?.[key]
    ?? messages['en-US']?.[key]
    ?? bundledLocales[locale]?.[key]
    ?? bundledLocales['en-US']?.[key]

  return interpolate(value, options)
}
