import { parseBatteryDump } from '../battery/index.js'

const MARKERS = [
  ['model', 'ro.product.model'],
  ['brand', 'ro.product.brand'],
  ['manufacturer', 'ro.product.manufacturer'],
  ['androidVersion', 'ro.build.version.release'],
  ['sdk', 'ro.build.version.sdk'],
  ['abi', 'ro.product.cpu.abi'],
  ['serialNo', 'ro.serialno'],
  ['buildId', 'ro.build.display.id'],
  ['securityPatch', 'ro.build.version.security_patch'],
  ['characteristics', 'ro.build.characteristics'],
]

function buildDeviceInfoCommand() {
  const reads = MARKERS.map(([key, prop]) => `echo "${key}:\$(getprop ${prop})"`)
  reads.push('echo "displaySize:\$(wm size | tr \'\\n\' \'|\')"')
  reads.push('echo "displayDensity:\$(wm density | tr \'\\n\' \'|\')"')
  reads.push('echo "batteryStart:"')
  reads.push('dumpsys battery')
  reads.push('echo "batteryEnd:"')
  return reads.join('; ')
}

export function parseDeviceInfo(id, output = '') {
  const info = {
    id,
    model: '',
    brand: '',
    manufacturer: '',
    androidVersion: '',
    sdk: '',
    abi: '',
    serialNo: '',
    buildId: '',
    securityPatch: '',
    characteristics: '',
    screen: {
      width: null,
      height: null,
      density: null,
    },
    battery: null,
  }

  const batteryLines = []
  let batterySection = false

  for (const rawLine of String(output).split(/\r?\n/)) {
    const line = rawLine.trim()

    if (line === 'batteryStart:') {
      batterySection = true
      continue
    }

    if (line === 'batteryEnd:') {
      batterySection = false
      continue
    }

    if (batterySection) {
      batteryLines.push(line)
      continue
    }

    const index = line.indexOf(':')

    if (index <= 0) {
      continue
    }

    const key = line.slice(0, index)
    const value = line.slice(index + 1).trim()

    if (key in info && typeof info[key] === 'string') {
      info[key] = value
      continue
    }

    if (key === 'displaySize') {
      const match = value.match(/(\d+)x(\d+)/)
      if (match) {
        info.screen.width = Number(match[1])
        info.screen.height = Number(match[2])
      }
      continue
    }

    if (key === 'displayDensity') {
      const match = value.match(/(\d+)/)
      if (match) {
        info.screen.density = Number(match[1])
      }
    }
  }

  if (batteryLines.length) {
    const parsed = parseBatteryDump(batteryLines.join('\n'))
    info.battery = parsed.computed
  }

  if (info.screen.width && info.screen.height && info.screen.width > info.screen.height) {
    const width = info.screen.width
    info.screen.width = info.screen.height
    info.screen.height = width
  }

  return info
}

export { buildDeviceInfoCommand }
