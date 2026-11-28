import { defineStore } from 'pinia'

export const useSystemStore = defineStore('app-system', () => {
  const resources = ref({
    cpu: { usage: 0, model: '', cores: 0, load: [0, 0, 0] },
    memory: { total: 0, free: 0, used: 0, percent: 0 },
    app: { cpu: 0, memory: 0, uptime: 0 },
    system: { platform: '', arch: '', release: '', hostname: '', uptime: 0 },
  })

  const versions = ref(null)
  const loading = ref(false)
  let pollTimer = null
  let refreshRequest = null
  let refreshUpdatedAt = 0

  async function refresh({ force = false, ttl = 1500 } = {}) {
    if (refreshRequest) {
      return refreshRequest
    }

    if (!force && Date.now() - refreshUpdatedAt < ttl) {
      return resources.value
    }

    loading.value = true

    refreshRequest = (async () => {
      try {
        resources.value = await window.$preload.ipcRenderer.invoke('get-system-resources')
        return resources.value
      }
      catch (error) {
        console.warn('system.refresh.error', error?.message || error)
        return resources.value
      }
      finally {
        loading.value = false
        refreshUpdatedAt = Date.now()
      }
    })()

    try {
      return await refreshRequest
    }
    finally {
      refreshRequest = null
    }
  }

  async function loadVersions() {
    if (versions.value) {
      return versions.value
    }

    try {
      versions.value = await window.$preload.ipcRenderer.invoke('get-system-versions')
    }
    catch (error) {
      console.warn('system.versions.error', error?.message || error)
    }

    return versions.value
  }

  function startPolling(interval = 6000) {
    stopPolling()
    refresh().catch(() => {})
    pollTimer = setInterval(() => {
      if (!document.hidden) {
        refresh().catch(() => {})
      }
    }, interval)
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const cpuUsage = computed(() => resources.value?.cpu?.usage || 0)
  const memoryPercent = computed(() => resources.value?.memory?.percent || 0)
  const appMemoryMb = computed(() => Math.round((resources.value?.app?.memory || 0) / 1024))

  return {
    resources,
    versions,
    loading,
    cpuUsage,
    memoryPercent,
    appMemoryMb,
    refresh,
    loadVersions,
    startPolling,
    stopPolling,
  }
})
