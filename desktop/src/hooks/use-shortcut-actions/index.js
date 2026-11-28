export function useShortcutActions() {
  const router = useRouter()
  const shortcutsStore = useShortcutsStore()
  const deviceStore = useDeviceStore()
  const preferenceStore = usePreferenceStore()
  const themeStore = useThemeStore()
  const operationsStore = useOperationsStore()
  const mirrorAction = useMirrorAction()
  const screenshotAction = useScreenshotAction()

  function firstOnlineDevice() {
    return deviceStore.list.find(item => ['device', 'emulator'].includes(item.status))
  }

  async function handleAction(id) {
    switch (id) {
      case 'show-panel':
        window.$preload.ipcRenderer.invoke('show-main-window')
        break
      case 'hide-panel':
        window.$preload.ipcRenderer.invoke('hide-main-window')
        break
      case 'open-devices':
        router.push('/device')
        break
      case 'open-settings':
        router.push('/preference')
        break
      case 'open-about':
        router.push('/about')
        break
      case 'refresh-devices': {
        const devices = await deviceStore.getList()

        for (const device of devices.filter(item => ['device', 'emulator'].includes(item.status))) {
          deviceStore.getDetails(device.id)
        }

        ElMessage.success(window.t('shortcuts.refreshed', { count: devices.length }))
        break
      }
      case 'mirror-first': {
        const device = firstOnlineDevice()

        if (!device) {
          ElMessage.warning(window.t('shortcuts.noDevice'))
          return false
        }

        operationsStore.add(
          'mirror',
          window.t('operations.mirror', { name: deviceStore.getDisplayName(device) }),
          device.id,
        )
        await mirrorAction.invoke(device)
        break
      }
      case 'screenshot-first': {
        const device = firstOnlineDevice()

        if (!device) {
          ElMessage.warning(window.t('shortcuts.noDevice'))
          return false
        }

        await screenshotAction.invoke(device)
        break
      }
      case 'toggle-theme': {
        const next = themeStore.isDark ? 'light' : 'dark'
        themeStore.update(next)
        preferenceStore.data.theme = next
        preferenceStore.setData(preferenceStore.data)
        ElMessage.success(window.t(next === 'dark' ? 'theme.dark.enabled' : 'theme.light.enabled'))
        break
      }
      default:
        break
    }

    return true
  }

  function init() {
    shortcutsStore.registerAll()

    const listener = (_, id) => {
      handleAction(id)
    }

    window.$preload.ipcRenderer.on('shortcut-triggered', listener)

    return () => {
      window.$preload.ipcRenderer.removeListener('shortcut-triggered', listener)
      window.$preload.ipcRenderer.invoke('shortcut-unregister-all')
    }
  }

  return {
    init,
    handleAction,
  }
}
