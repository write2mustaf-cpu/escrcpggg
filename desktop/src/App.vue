<template>
  <el-config-provider :locale="locale" :size="size">
    <Layouts />
  </el-config-provider>
</template>

<script setup>
import Layouts from './layouts/index.vue'

const router = useRouter()

const { locale, size } = useWindowStateSync()

window.$preload.ipcRenderer.on('quit-before', async () => {
  ElLoading.service({
    lock: true,
    text: window.t('appClose.quit.loading'),
  })
})

const startApp = useStartApp()
const deviceStore = useDeviceStore()
const sessionsStore = useSessionsStore()
const { init: initShortcuts } = useShortcutActions()

let disposeShortcuts = null

window.$preload.ipcRenderer.on('execute-arguments-change', async (event, params) => {
  startApp.open(params)
})

window.$preload.ipcRenderer.on('navigate-to-route', (event, route) => {
  router.push(route)
})

onMounted(async () => {
  showTips()
  startApp.open()

  disposeShortcuts = initShortcuts()
  sessionsStore.startPolling()

  try {
    await deviceStore.getList()
  }
  catch (error) {
    console.warn('app.device-list.error', error?.message || error)
  }

  deviceStore.startAutoReconnect()
})

onBeforeUnmount(() => {
  disposeShortcuts?.()
  sessionsStore.stopPolling()
  deviceStore.stopAutoReconnect()
})

async function showTips() {
  const { getScrcpy } = window.$preload.configs || {}

  const scrcpyPath = getScrcpy?.({ store: window.$preload.store })

  if (scrcpyPath) {
    return false
  }

  ElMessageBox.alert(
    `<div>
      ${window.t('dependencies.lack.content', {
        name: '<a class="hover:underline text-primary-500" href="https://github.com/Genymobile/scrcpy" target="_blank">scrcpy</a>',
      })}
    <div>`,
    window.t('dependencies.lack.title'),
    {
      dangerouslyUseHTMLString: true,
    },
  )
}
</script>

<style lang="postcss">
</style>
