import { defaultsDeep, keyBy } from 'lodash-es'
import { deviceStatus as deviceStatusDict } from '$/dicts/device/index.js'

export function withTimeout(promise, timeout, fallback) {
  const hasFallback = arguments.length >= 3
  let timer = null

  const deadline = new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      if (hasFallback) {
        resolve(fallback)
      }
      else {
        reject(new Error(`Device request timed out after ${timeout}ms`))
      }
    }, timeout)
  })

  return Promise.race([Promise.resolve(promise), deadline])
    .finally(() => clearTimeout(timer))
}

/**
 * Retrieve device name
 */
export function getDeviceName(device) {
  return device.product ? device.product.split(':')[1] : 'Unauthorized device'
}

/**
 * Get device remark
 */
export function getRemark(deviceId) {
  const value = window.$preload.store.get('device')?.[deviceId]?.remark
  return value
}

/**
 * Get history devices list
 */
export function getHistoryDevices() {
  const devices = window.$preload.store.get('device') || {}

  const value = Object.values(devices).map(device => ({
    ...device,
  }))

  return value
}

/**
 * Get currently connected devices
 */
export async function getCurrentDevices() {
  const [devices = [], deviceStore = {}] = await Promise.all([
    withTimeout(window.$preload.adb.getDeviceList(), 15000),
    Promise.resolve(window.$preload.store.get('device') || {}),
  ])

  return devices.map(device => ({
    ...device,
    id: device.id,
    status: device.type,
    name: getDeviceName(device),
    wifi: ([':', '_adb-tls-connect']).some(item => device.id.includes(item)),
    remark: deviceStore[device.id]?.remark,
  }))
}

export const deviceSortModel = deviceStatusDict.reduce((obj, item, index) => {
  obj[item.value] = index
  return obj
}, {})

/**
 * Merge history and current device lists
 * @param {Array} historyDevices - History devices list
 * @param {Array} currentDevices - Current devices list
 * @returns {Array} Merged device list
 */
export function mergeDevices(historyDevices, currentDevices) {
  // Merge device lists: current devices take precedence; history devices as defaults
  const historyDeviceMap = keyBy(historyDevices, 'id')
  const currentDeviceMap = keyBy(currentDevices, 'id')
  const mergedDeviceList = Object.values(defaultsDeep(currentDeviceMap, historyDeviceMap))

  // Sort by device status
  const sortedDeviceList = mergedDeviceList.sort((a, b) => deviceSortModel[a.status] - deviceSortModel[b.status])

  return sortedDeviceList
}

let lastSavedSignature = null

/**
 * Save device information to store.
 *
 * Device polling runs frequently, so avoid a synchronous electron-store write
 * when the persisted payload has not changed.
 */
export function saveDevicesToStore(devices) {
  const cleanedDevices = devices
    .filter(device => !['unauthorized'].includes(device.status))
    .map(device => ({
      ...device,
      status: 'offline',
      type: 'offline',
    }))

  const signature = cleanedDevices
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

  if (signature === lastSavedSignature) {
    return false
  }

  lastSavedSignature = signature
  window.$preload.store.set('device', keyBy(cleanedDevices, 'id'))
  return true
}
