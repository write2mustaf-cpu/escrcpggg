import { defineStore } from 'pinia'

export const useSessionsStore = defineStore('app-sessions', () => {
  const list = ref([])
  const loading = ref(false)
  let pollTimer = null
  let refreshRequest = null
  let refreshUpdatedAt = 0

  async function refresh({ force = false, ttl = 1500 } = {}) {
    if (refreshRequest) {
      if (!force) {
        return refreshRequest
      }

      await refreshRequest.catch(() => {})
    }

    if (!force && Date.now() - refreshUpdatedAt < ttl) {
      return list.value
    }

    loading.value = true

    refreshRequest = (async () => {
      try {
        const value = await window.$preload.scrcpy.sessions()
        list.value = Array.isArray(value) ? value : []
        return list.value
      }
      catch (error) {
        console.warn('sessions.refresh.error', error?.message || error)
        return list.value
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

  function activeFor(serial) {
    return list.value.filter(item => item.serial === serial)
  }

  async function stop(serial) {
    const count = await window.$preload.scrcpy.stopSession(serial)
    await refresh({ force: true })
    return count
  }

  async function stopAll() {
    const count = await window.$preload.scrcpy.stopAllSessions()
    await refresh({ force: true })
    return count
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

  const count = computed(() => list.value.length)
  const types = computed(() => {
    return list.value.reduce((result, item) => {
      result[item.type] = (result[item.type] || 0) + 1
      return result
    }, {})
  })

  return {
    list,
    loading,
    count,
    types,
    refresh,
    activeFor,
    stop,
    stopAll,
    startPolling,
    stopPolling,
  }
})
