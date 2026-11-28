import { allSettledWrapper } from '$/utils/index.js'
import { adaptiveMessage } from '$/utils/modal/index.js'

export function useScreenshotAction({ floating } = {}) {
  const deviceStore = useDeviceStore()
  const preferenceStore = usePreferenceStore()
  const operationsStore = useOperationsStore()

  const loading = ref(false)

  function invoke(...args) {
    const [devices] = args

    if (Array.isArray(devices)) {
      return multipleInvoke(...args)
    }

    return singleInvoke(...args)
  }

  async function singleInvoke(device, { silent = false, skipClipboard = false } = {}) {
    let closeLoading

    if (!silent && !floating) {
      closeLoading = ElMessage.loading(
        window.t('device.control.capture.progress', {
          deviceName: deviceStore.getLabel(device),
        }),
      ).close
    }

    const fileName = `${deviceStore.getLabel(
      device,
      'screenshot',
    )}.jpg`

    const deviceConfig = preferenceStore.getDataWithFallback(device.id)
    const savePath = window.$preload.path.resolve(deviceConfig.saveDir, fileName)

    operationsStore.add(
      'screenshot',
      window.t('operations.screenshot', { name: deviceStore.getLabel(device) }),
      device.id,
    )

    try {
      await window.$preload.adb.screencap(device.id, { savePath })
      if (!skipClipboard) {
        window.$preload.ipcRenderer.invoke('copy-file-to-clipboard', savePath)
      }
    }
    catch (error) {
      operationsStore.add(
        'error',
        window.t('operations.screenshot.failed', { name: deviceStore.getLabel(device) }),
        error?.message || String(error),
        'error',
      )

      if (error.message) {
        ElMessage.warning(error.message)
      }
      return false
    }

    if (silent) {
      return savePath
    }

    closeLoading?.()

    const successMessage = `${window.t(
      'device.control.capture.success.message.title',
    )}`

    adaptiveMessage(successMessage, { type: 'success', system: floating })

    return savePath
  }

  async function multipleInvoke(devices) {
    loading.value = true

    const closeMessage = ElMessage.loading(
      window.t('device.control.capture.progress', {
        deviceName: window.t('common.device'),
      }),
    ).close

    const results = await allSettledWrapper(devices, (item) => {
      return singleInvoke(item, { silent: true, skipClipboard: true })
    })

    const savedPaths = results
      .filter(r => r.status === 'fulfilled' && r.value && r.value !== false)
      .map(r => r.value)

    if (savedPaths.length > 0) {
      window.$preload.ipcRenderer.invoke('copy-file-to-clipboard', savedPaths)
    }

    closeMessage()

    ElMessage.success(window.t('common.success.batch'))

    loading.value = false
  }

  return {
    invoke,
    loading,
    singleInvoke,
    multipleInvoke,
  }
}

export default useScreenshotAction
