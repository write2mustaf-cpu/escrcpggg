import { defineStore } from 'pinia'
import dayjs from 'dayjs'
import { capitalize } from 'lodash-es'
import { name as packageName } from '$root/package.json'
import {
  getCurrentDevices,
  getHistoryDevices,
  mergeDevices,
  saveDevicesToStore,
  withTimeout,
} from './helpers/index.js'

const $electronStore = window.$preload.store

export const useDeviceStore = defineStore('app-device', () => {
  const list = ref([])
  const config = ref({})
  const details = reactive({})
  const detailLoading = reactive({})
  const detailUpdatedAt = reactive({})
  const reconnectAttempts = reactive({})
  const detailRequests = new Map()
  let reconnectTimer = null
  let listRequest = null
  let listUpdatedAt = 0
  let listInitialized = false
  let listSignature = ''
  let detailPersistTimer = null

  loadCachedDetails()

  function init() {
    config.value = {
      ...($electronStore.get('device') || {}),
    }

    loadCachedDetails()

    return config.value
  }

  function loadCachedDetails() {
    const cached = $electronStore.get('deviceDetails') || {}

    Object.entries(cached).forEach(([deviceId, entry]) => {
      if (!entry?.value || details[deviceId]) {
        return
      }

      details[deviceId] = entry.value
      detailUpdatedAt[deviceId] = Number(entry.updatedAt) || 0
    })
  }

  function persistDetails() {
    if (detailPersistTimer) {
      clearTimeout(detailPersistTimer)
    }

    detailPersistTimer = setTimeout(() => {
      const payload = {}

      Object.entries(details)
        .sort(([a], [b]) => (detailUpdatedAt[b] || 0) - (detailUpdatedAt[a] || 0))
        .slice(0, 100)
        .forEach(([deviceId, value]) => {
          payload[deviceId] = {
            value,
            updatedAt: detailUpdatedAt[deviceId] || 0,
          }
        })

      $electronStore.set('deviceDetails', payload)
      detailPersistTimer = null
    }, 600)
  }

  function getLabel(device, params) {
    const data = device?.id
      ? device
      : list.value.find(item => item.id === device)

    if (!data) {
      return ''
    }

    const appName = capitalize(packageName)
    const deviceSerial = data.id.replaceAll(/[<>:"/\\|?*]/g, '_')
    // Fallback for devices without remark/name (e.g. partially hydrated payloads)
    // so labels and generated file names never contain a literal `undefined`.
    const displayName = data.remark || data.name || window.t?.('common.unknownDevice') || 'Unknown Device'
    const deviceName = `${displayName}[${deviceSerial}]`
    const currentTime = dayjs().format('YYYYMMDDHHmmss')
    let value = `${deviceName}-${appName}`

    const createPreset = type => `${deviceName}-${capitalize(type)}-${appName}`

    const presets = {
      screenshot: `${deviceName}-Screenshot-${currentTime}`,
      name: deviceName,
    }

    if (typeof params === 'function') {
      value = params({
        data,
        appName,
        deviceName,
        currentTime,
      })
    }
    else if (params && typeof params === 'string') {
      value = presets[params] || createPreset(params)
    }

    return value
  }

  function getListSignature(devices) {
    return devices
      .map(device => [
        device.id,
        device.status,
        device.name,
        device.remark,
        device.wifi,
        device.serialNo,
        device.screenWidth,
        device.screenHeight,
      ].join('|'))
      .join(';')
  }

  async function getList({ force = false, ttl = 1200 } = {}) {
    if (listRequest) {
      if (!force) {
        return listRequest
      }

      await listRequest.catch(() => {})
    }

    if (!force && listInitialized && Date.now() - listUpdatedAt < ttl) {
      return list.value
    }

    listRequest = (async () => {
      const historyDevices = getHistoryDevices()
      const currentDevices = await getCurrentDevices()
      const mergedDevices = mergeDevices(historyDevices, currentDevices)
      const signature = getListSignature(mergedDevices)

      saveDevicesToStore(mergedDevices)

      if (signature !== listSignature) {
        listSignature = signature
        list.value = mergedDevices
      }

      listUpdatedAt = Date.now()
      listInitialized = true
      return list.value
    })()

    try {
      return await listRequest
    }
    finally {
      listRequest = null
    }
  }

  function setRemark(deviceId, value) {
    $electronStore.set(['device', deviceId, 'remark'], value)
    init()
  }

  function isOnline(device) {
    return ['device', 'emulator'].includes(device?.status)
  }

  function refreshDetails(deviceId) {
    if (detailRequests.has(deviceId)) {
      return detailRequests.get(deviceId)
    }

    detailLoading[deviceId] = true

    const request = (async () => {
      try {
        const value = await withTimeout(
          window.$preload.adb.getDeviceInfo(deviceId),
          12000,
        )
        details[deviceId] = value
        detailUpdatedAt[deviceId] = Date.now()
        persistDetails()
        return value
      }
      catch (error) {
        console.warn('device.getDetails.error', error?.message || error)
        return details[deviceId] || null
      }
      finally {
        detailLoading[deviceId] = false
      }
    })()

    detailRequests.set(deviceId, request)

    return request.finally(() => {
      detailRequests.delete(deviceId)
    })
  }

  async function getDetails(deviceId, { force = false, ttl = 120000 } = {}) {
    if (!deviceId) {
      return null
    }

    const cached = details[deviceId]

    if (!force && cached) {
      if (Date.now() - (detailUpdatedAt[deviceId] || 0) < ttl) {
        return cached
      }

      refreshDetails(deviceId).catch(() => {})
      return cached
    }

    return refreshDetails(deviceId)
  }

  function getDetail(deviceId) {
    return details[deviceId] || null
  }

  function getDisplayName(device) {
    const data = typeof device === 'string' ? list.value.find(item => item.id === device) : device
    const detail = data?.id ? getDetail(data.id) : null

    return data?.remark || data?.name || detail?.model || window.t?.('common.unknownDevice') || 'Unknown Device'
  }

  function parseWirelessAddress(deviceId = '') {
    const match = String(deviceId).match(/^(\d{1,3}(?:\.\d{1,3}){3}):(\d{2,5})$/)

    if (!match) {
      return null
    }

    return {
      host: match[1],
      port: match[2],
    }
  }

  async function reconnect(deviceId, { silent = true } = {}) {
    const address = parseWirelessAddress(deviceId)

    if (!address) {
      return false
    }

    const operationsStore = useOperationsStore()

    try {
      await window.$preload.adb.connect(address.host, address.port)
      operationsStore.add(
        'connect',
        window.t?.('operations.reconnect.success', { id: deviceId }) || `Reconnected ${deviceId}`,
        address.host,
      )
      await getList({ force: true })
      return true
    }
    catch (error) {
      if (!silent) {
        ElMessage.warning(error?.message || String(error))
      }
      return false
    }
  }

  async function reconnectOfflineDevices() {
    const common = $electronStore.get('common') || {}

    if (common.autoConnect === false || common.autoReconnect === false) {
      return false
    }

    const candidates = list.value.filter((device) => {
      if (isOnline(device) || !device.wifi || !parseWirelessAddress(device.id)) {
        return false
      }

      const lastAttempt = reconnectAttempts[device.id] || 0

      return Date.now() - lastAttempt > 30000
    })

    if (!candidates.length) {
      return false
    }

    for (const device of candidates) {
      reconnectAttempts[device.id] = Date.now()
    }

    let cursor = 0
    const worker = async () => {
      while (cursor < candidates.length) {
        const device = candidates[cursor++]
        await reconnect(device.id, { silent: true })
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(2, candidates.length) }, worker),
    )

    return true
  }

  function startAutoReconnect(interval = 20000) {
    stopAutoReconnect()

    reconnectOfflineDevices().catch(() => {})

    reconnectTimer = setInterval(() => {
      if (!document.hidden) {
        reconnectOfflineDevices().catch(() => {})
      }
    }, interval)

    return stopAutoReconnect
  }

  function stopAutoReconnect() {
    if (reconnectTimer) {
      clearInterval(reconnectTimer)
      reconnectTimer = null
    }
  }

  const onlineList = computed(() => list.value.filter(isOnline))
  const offlineList = computed(() => list.value.filter(item => !isOnline(item)))
  const wirelessList = computed(() => list.value.filter(item => item.wifi))

  return {
    list,
    config,
    details,
    detailLoading,
    detailUpdatedAt,
    onlineList,
    offlineList,
    wirelessList,
    init,
    getLabel,
    getList,
    setRemark,
    isOnline,
    getDetails,
    getDetail,
    getDisplayName,
    reconnect,
    reconnectOfflineDevices,
    startAutoReconnect,
    stopAutoReconnect,
  }
})
