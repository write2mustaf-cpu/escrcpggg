import { defineStore } from 'pinia'

const STORE_KEY = 'shortcuts.config'

export const shortcutActions = [
  {
    id: 'show-panel',
    label: 'shortcuts.action.showPanel',
    hint: 'shortcuts.action.showPanel.hint',
    icon: 'i-ph-arrows-out',
    default: 'CommandOrControl+Alt+E',
  },
  {
    id: 'hide-panel',
    label: 'shortcuts.action.hidePanel',
    hint: 'shortcuts.action.hidePanel.hint',
    icon: 'i-ph-arrows-in',
    default: 'CommandOrControl+Alt+H',
  },
  {
    id: 'open-devices',
    label: 'shortcuts.action.openDevices',
    hint: 'shortcuts.action.openDevices.hint',
    icon: 'i-ph-device-mobile',
    default: 'CommandOrControl+Alt+D',
  },
  {
    id: 'open-settings',
    label: 'shortcuts.action.openSettings',
    hint: 'shortcuts.action.openSettings.hint',
    icon: 'i-ph-gear-six',
    default: 'CommandOrControl+Alt+S',
  },
  {
    id: 'open-about',
    label: 'shortcuts.action.openAbout',
    hint: 'shortcuts.action.openAbout.hint',
    icon: 'i-ph-info',
    default: 'CommandOrControl+Alt+I',
  },
  {
    id: 'refresh-devices',
    label: 'shortcuts.action.refreshDevices',
    hint: 'shortcuts.action.refreshDevices.hint',
    icon: 'i-ph-arrows-clockwise',
    default: 'CommandOrControl+Alt+R',
  },
  {
    id: 'mirror-first',
    label: 'shortcuts.action.mirrorFirst',
    hint: 'shortcuts.action.mirrorFirst.hint',
    icon: 'i-ph-monitor-play',
    default: 'CommandOrControl+Alt+M',
  },
  {
    id: 'screenshot-first',
    label: 'shortcuts.action.screenshotFirst',
    hint: 'shortcuts.action.screenshotFirst.hint',
    icon: 'i-ph-camera',
    default: 'CommandOrControl+Alt+P',
  },
  {
    id: 'toggle-theme',
    label: 'shortcuts.action.toggleTheme',
    hint: 'shortcuts.action.toggleTheme.hint',
    icon: 'i-ph-moon-stars',
    default: 'CommandOrControl+Alt+T',
  },
]

const defaultConfig = Object.fromEntries(
  shortcutActions.map(action => [action.id, action.default]),
)

function read() {
  try {
    const value = window.$preload.store.get(STORE_KEY)
    return { ...defaultConfig, ...(value || {}) }
  }
  catch {
    return { ...defaultConfig }
  }
}

export const useShortcutsStore = defineStore('app-shortcuts', () => {
  const config = ref(read())
  const registered = ref({})
  const failures = ref({})
  const registering = ref(false)

  function persist() {
    window.$preload.store.set(STORE_KEY, { ...config.value })
  }

  function getAccelerator(id) {
    return config.value[id] || ''
  }

  async function registerAll() {
    registering.value = true
    registered.value = {}
    failures.value = {}

    try {
      await window.$preload.ipcRenderer.invoke('shortcut-unregister-all')

      await Promise.all(shortcutActions.map(async (action) => {
        const accelerator = config.value[action.id]

        if (!accelerator) {
          return
        }

        try {
          const result = await window.$preload.ipcRenderer.invoke('shortcut-register', {
            id: action.id,
            accelerator,
          })

          if (result?.success) {
            registered.value[action.id] = accelerator
          }
          else {
            failures.value[action.id] = result?.error || window.t('shortcuts.error.register')
          }
        }
        catch (error) {
          failures.value[action.id] = error?.message || String(error)
        }
      }))
    }
    finally {
      registering.value = false
    }
  }

  async function setAccelerator(id, accelerator) {
    config.value[id] = accelerator || ''
    persist()
    await registerAll()
    return !failures.value[id]
  }

  async function resetOne(id) {
    config.value[id] = defaultConfig[id] || ''
    persist()
    await registerAll()
  }

  async function resetAll() {
    config.value = { ...defaultConfig }
    persist()
    await registerAll()
  }

  async function clearOne(id) {
    config.value[id] = ''
    persist()
    await registerAll()
  }

  function reload() {
    config.value = read()
  }

  return {
    config,
    registered,
    failures,
    registering,
    getAccelerator,
    registerAll,
    setAccelerator,
    resetOne,
    resetAll,
    clearOne,
    reload,
  }
})
