import { getUiMessage } from '$/locales/ui/index.js'

const language = ref(window.$preload.i18n.getCurrentLanguage())

window.$preload.i18n.onLanguageChanged((lang) => {
  language.value = lang
})

export function useI18n() {
  function t(key, options) {
    language.value

    const translated = window.$preload.i18n.t(key, options)

    if (translated === key) {
      return getUiMessage(key, language.value, options) ?? key
    }

    return translated
  }

  return {
    t,
    language,
  }
}
