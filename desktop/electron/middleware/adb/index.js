import fs from 'node:fs'
import path from 'node:path'
import { desktopPath, yadbPath } from '$electron/configs/index.js'
import electronStore from '$electron/helpers/store/index.js'
import { Adb } from '@devicefarmer/adbkit'
import { createAdbx } from '@escrcpy/adbx'
import pLimit from 'p-limit'
import dayjs from 'dayjs'
import { ProcessManager } from '$electron/process/manager.js'
import { sheller } from '$electron/helpers/shell/index.js'
import { parseBatteryDump } from './helpers/battery/index.js'
import { buildDeviceInfoCommand, parseDeviceInfo } from './helpers/device-info/index.js'
import { ADBDownloader } from './helpers/downloader/index.js'
import adbScanner, { MDNS_CONFIG, probeDeviceCandidates, scanMdnsDevices } from './helpers/scanner/index.js'
import { ADBUploader } from './helpers/uploader/index.js'
import { electronAPI } from '@electron-toolkit/preload'
import { readDirWithStat } from './helpers/explorer/index.js'
import { setupEnvPath } from '$electron/process/helper.js'
import { filterConnectedDevices } from './helpers/index.js'

const processManager = new ProcessManager()

let client = null
let adbx = null

export function getAdbx() {
  if (!adbx) {
    throw new Error('ADB middleware has not been initialized')
  }

  return adbx
}

electronAPI.ipcRenderer.on('quit-before', () => {
  client?.kill?.()
  processManager.kill()
})

electronStore.onDidChange('common.adbDir', async (...args) => {
  const [value, oldValue] = args

  if (value === oldValue) {
    return false
  }

  try {
    await client?.kill?.()
    await processManager.kill()
  }
  catch (error) {
    console.warn(error.message)
  }

  init()
})

function normalizeAdbError(error) {
  const message = error?.stderr || error?.message
  throw new Error(message)
}

function withTimeout(promise, timeout, fallback) {
  const hasFallback = arguments.length >= 3
  let timer = null

  const deadline = new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      if (hasFallback) {
        resolve(fallback)
      }
      else {
        reject(new Error(`ADB operation timed out after ${timeout}ms`))
      }
    }, timeout)
  })

  return Promise.race([Promise.resolve(promise), deadline])
    .finally(() => clearTimeout(timer))
}

async function shell(command) {
  const adbProcess = sheller(`adb ${command}`, {
    shell: true,
    encoding: 'utf8',
  })

  processManager.add(adbProcess)

  const promise = adbProcess.catch(normalizeAdbError)

  return Object.assign(adbProcess, {
    then: promise.then.bind(promise),
    catch: promise.catch.bind(promise),
    finally: promise.finally.bind(promise),
  })
}

async function deviceShell(id, command) {
  return getAdbx().shell(id, command)
}

async function kill(...params) {
  return client.kill(...params)
}

async function getDeviceIP(id) {
  try {
    const { stdout } = await shell(`-s ${id} shell ip -f inet addr show wlan0`)
    const reg = /inet ([0-9.]+)\/\d+/
    const match = stdout.match(reg)
    const value = match[1]

    return value
  }
  catch (error) {
    console.warn('adb.getDeviceIP.error', error.message)
  }
}

async function tcpip(id, port = 5555) {
  return client.getDevice(id).tcpip(port)
}

async function screencap(deviceId, options = {}) {
  const { returnBase64 = false } = options

  const screenshot = await getAdbx().screenshot.capture(deviceId)

  if (returnBase64) {
    return screenshot.toString('base64')
  }

  const fileName = `Screencap-${dayjs().format('YYYY-MM-DD-HH-mm-ss')}.png`
  const savePath = options.savePath || path.join(electronStore.get('common.saveDir') || desktopPath, fileName)

  await fs.promises.writeFile(savePath, screenshot)
  return true
}

async function install(id, path) {
  return getAdbx().install(id, path)
}

async function uninstall(id, path) {
  return getAdbx().uninstall(id, path)
}

async function isInstalled(id, pkg) {
  return getAdbx().isInstalled(id, pkg)
}

async function version() {
  return client.version()
}

let deviceTracker = null

async function unwatch() {
  if (deviceTracker) {
    deviceTracker.end()
    deviceTracker = null
  }

  return true
}

async function watch(callback) {
  await unwatch()

  const tracker = await client.trackDevices()
  deviceTracker = tracker

  const serialize = device => device
    ? {
        id: device.id,
        type: device.type,
        product: device.product,
        model: device.model,
        device: device.device,
        path: device.path,
      }
    : null

  tracker.on('add', (ret) => {
    callback('add', serialize(ret))
  })

  tracker.on('remove', (device) => {
    callback('remove', serialize(device))
  })

  tracker.on('end', () => {
    if (deviceTracker === tracker) {
      deviceTracker = null
    }
    callback('end', null)
  })

  tracker.on('error', (err) => {
    callback('error', { message: err?.message || String(err) })
  })

  return true
}

async function readdir(id, currentPath) {
  const device = await client.getDevice(id)

  const value = await readDirWithStat(device, currentPath)

  return value
}

async function push(id, filePath, args = {}) {
  const { progress, saveDir = '/sdcard/Download' } = args

  const fileName = path.basename(filePath)

  const fullSavePath = `${saveDir}/${fileName}`.replace(/\/+/g, '/')

  const transfer = await client.getDevice(id).push(filePath, fullSavePath)

  return new Promise((resolve, reject) => {
    transfer.on('progress', (stats) => {
      progress?.(stats)
    })

    transfer.on('end', () => {
      resolve(fullSavePath)
    })

    transfer.on('error', (err) => {
      reject(err)
    })
  })
}

async function pull(id, filePath, args = {}) {
  const { progress, saveDir = '../' } = args

  const fileName = path.basename(filePath)

  const fullSavePath = path.resolve(saveDir, fileName)

  const transfer = await client.getDevice(id).pull(filePath)

  return new Promise((resolve, reject) => {
    transfer.on('progress', (stats) => {
      progress?.(stats)
    })

    transfer.on('end', () => {
      resolve(fullSavePath)
    })

    transfer.on('error', (err) => {
      reject(err)
    })

    transfer.pipe(fs.createWriteStream(fullSavePath))
  })
}

async function scannerConnect(password, options = {}) {
  return adbScanner.connect({
    password,
    adb: {
      pair,
      connect,
      shell,
    },
    ...options,
  })
}

async function discoverConnect(options = {}) {
  const {
    timeout = MDNS_CONFIG.DISCOVER_TIMEOUT,
    probeTimeout = MDNS_CONFIG.PROBE_TIMEOUT,
    ports = MDNS_CONFIG.DEFAULT_PROBE_PORTS,
    concurrency = Number(electronStore.get('common.concurrencyLimit') ?? 5),
    excludeConnected = true,
    onStatus = () => {},
    onDevice = () => {},
  } = options

  const devices = await scanMdnsDevices({
    timeout,
    onStatus,
    onDevice,
  })

  if (!devices.length) {
    return {
      success: false,
      errorCode: 'NO_DEVICES',
      error: 'No wireless debugging devices discovered',
      devices: [],
      results: [],
    }
  }

  const reachableDevices = await probeDeviceCandidates(devices, {
    ports,
    timeout: probeTimeout,
    concurrency,
    onStatus,
    onDevice,
  })

  if (!reachableDevices.length) {
    onStatus('unreachable')

    return {
      success: false,
      errorCode: 'NO_REACHABLE_DEVICES',
      error: 'No reachable ADB ports discovered',
      devices,
      results: [],
    }
  }

  const connectableDevices = await filterConnectedDevices(reachableDevices, {
    client,
    excludeConnected,
  })

  if (!connectableDevices.length) {
    onStatus('connected')

    return {
      success: false,
      errorCode: 'NO_UNCONNECTED_DEVICES',
      error: 'Discovered devices are already connected',
      devices,
      results: [],
    }
  }

  const limit = pLimit(concurrency)
  const results = await Promise.all(
    connectableDevices.map(device =>
      limit(async () => {
        onStatus('connecting', device)

        try {
          const message = await connect(device.address, device.port)
          const result = {
            ...device,
            success: true,
            message,
          }

          onStatus('connected', result)

          return result
        }
        catch (error) {
          const result = {
            ...device,
            success: false,
            message: error?.message || error?.cause?.message || error,
          }

          onStatus('connect-error', result)

          return result
        }
      }),
    ),
  )

  const success = results.some(item => item.success)

  if (!success) {
    onStatus('error')
  }

  return {
    success,
    errorCode: success ? undefined : 'NO_CONNECTED_DEVICES',
    error: success ? undefined : 'Failed to connect discovered devices',
    devices,
    results,
  }
}

async function battery(id) {
  const res = await deviceShell(id, 'dumpsys battery')

  const value = parseBatteryDump(res)

  return value
}

async function getDeviceInfo(id) {
  const output = await withTimeout(
    deviceShell(id, buildDeviceInfoCommand()),
    10000,
  )

  return parseDeviceInfo(id, output)
}

async function pair(host, port, code) {
  const address = port ? `${host}:${port}` : host

  const { stderr, stdout } = await shell(`pair ${address} ${code}`)

  if (stderr) {
    throw stderr
  }

  return stdout
}

async function connect(host, port) {
  const address = port ? `${host}:${port}` : host

  const { stderr, stdout } = await shell(`connect ${address}`)

  if (stderr) {
    throw stderr
  }

  const errorKeys = ['cannot', 'failed']

  if (errorKeys.some(item => stdout.includes(item))) {
    throw stdout
  }

  return stdout
}

async function disconnect(host, port) {
  const address = port ? `${host}:${port}` : host

  const { stderr, stdout } = await shell(`disconnect ${address}`)

  if (stderr) {
    throw stderr
  }

  return stdout
}

function uploader(options = {}) {
  const { deviceId, localPaths, remotePath = '/sdcard/Download', ...initialOptions } = options

  const uploader = new ADBUploader({
    adb: client,
    onError: (error, file) => {
      console.error(`Error uploading ${file}:`, error)
    },
    ...initialOptions,
  })

  return {
    context: uploader,
    start: () => uploader.uploadTo(
      remotePath,
      localPaths,
      deviceId,
    ),
    cancel: () => uploader.cancel(),
  }
}

function downloader(options = {}) {
  const { deviceId, items, localPath, ...initialOptions } = options

  const downloaderInstance = new ADBDownloader({
    adb: client,
    onError: (error, file) => {
      console.error(`Error downloading ${file}:`, error)
    },
    ...initialOptions,
  })

  return {
    context: downloaderInstance,
    start: () => downloaderInstance.downloadTo(deviceId, items, localPath),
    preview: () => downloaderInstance.previewTasks(deviceId, items),
    cancel: () => downloaderInstance.cancel(),
  }
}

async function waitForDevice(id) {
  const device = client.getDevice(id)

  return device.waitForDevice()
}

async function getSerialNo(id) {
  let value = id

  try {
    value = await getAdbx().deviceInfo.serialNo(id)
  }
  catch (error) {
    console.error('getSerialNo.error', error?.message || error)
  }

  return value
}

async function getScreenSize(id) {
  try {
    return await getAdbx().deviceInfo.getScreenSize(id)
  }
  catch (error) {
    console.error('getScreenSize.error', error?.message || error)
  }

  return null
}

const DEVICE_META_TTL = 5 * 60 * 1000
const DEVICE_META_ERROR_TTL = 30 * 1000
const deviceMetaCache = new Map()

async function getDeviceMeta(id) {
  const cached = deviceMetaCache.get(id)

  if (cached) {
    const ttl = cached.value ? DEVICE_META_TTL : DEVICE_META_ERROR_TTL

    if (Date.now() - cached.at < ttl) {
      return cached.value
    }
  }

  const [serialNo, screenSize] = await Promise.all([
    withTimeout(getSerialNo(id), 8000, id),
    withTimeout(getScreenSize(id), 8000, null),
  ])

  const value = {
    serialNo,
    screenWidth: screenSize?.width ?? null,
    screenHeight: screenSize?.height ?? null,
  }

  deviceMetaCache.set(id, { value, at: Date.now() })
  return value
}

async function getDeviceList() {
  const listDevicesWithPaths = await withTimeout(
    client.listDevicesWithPaths(),
    12000,
  )
  const devices = listDevicesWithPaths.filter(item => !['offline'].includes(item.type))

  const activeIds = new Set(devices.map(item => item.id))

  for (const id of deviceMetaCache.keys()) {
    if (!activeIds.has(id)) {
      deviceMetaCache.delete(id)
    }
  }

  const concurrencyLimit = Math.min(
    Number(electronStore.get('common.concurrencyLimit') ?? 6) || 6,
    6,
  )
  const limit = pLimit(concurrencyLimit)

  const value = await Promise.all(
    devices.map(item =>
      limit(async () => {
        const online = ['device', 'emulator'].includes(item.type)
        const meta = online ? await getDeviceMeta(item.id) : {}

        return {
          ...item,
          ...meta,
        }
      }),
    ),
  )

  return value
}

function init() {
  // Setup the PATH environment variable by injecting necessary tool paths
  setupEnvPath()

  client = Adb.createClient()

  adbx = createAdbx({
    adb: client,
    yadbPath,
  })
}

async function killProcesses() {
  return processManager.kill()
}

export default {
  shell,
  init,
  getScreenSize,
  getDeviceList,
  deviceShell,
  kill,
  pair,
  connect,
  disconnect,
  getDeviceIP,
  tcpip,
  screencap,
  install,
  uninstall,
  isInstalled,
  version,
  push,
  pull,
  watch,
  unwatch,
  readdir,
  scannerConnect,
  discoverConnect,
  battery,
  getDeviceInfo,
  uploader,
  downloader,
  waitForDevice,
  getSerialNo,
  killProcesses,
}
