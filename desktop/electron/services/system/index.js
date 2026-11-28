import os from 'node:os'
import { app, ipcMain, shell } from 'electron'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function snapshotCpus() {
  return os.cpus().map((cpu) => {
    const { user, nice, sys, idle, irq } = cpu.times
    return {
      idle,
      total: user + nice + sys + idle + irq,
    }
  })
}

function calculateCpuUsage(start, end) {
  const total = end.reduce((sum, cpu, index) => {
    const previous = start[index]

    if (!previous) {
      return sum
    }

    return sum + Math.max(0, cpu.total - previous.total)
  }, 0)

  const idle = end.reduce((sum, cpu, index) => {
    const previous = start[index]

    if (!previous) {
      return sum
    }

    return sum + Math.max(0, cpu.idle - previous.idle)
  }, 0)

  if (!total) {
    return 0
  }

  return Number((((total - idle) / total) * 100).toFixed(1))
}

async function getResources() {
  const start = snapshotCpus()

  await sleep(350)

  const cpuUsage = calculateCpuUsage(start, snapshotCpus())
  const totalMemory = os.totalmem()
  const freeMemory = os.freemem()
  const usedMemory = totalMemory - freeMemory

  let appCpu = 0
  let appMemory = 0

  try {
    app.getAppMetrics().forEach((metric) => {
      appCpu += metric.cpu?.percentCPUUsage || 0
      appMemory += metric.memory?.workingSetSize || 0
    })
  }
  catch {
    // Metrics are unavailable very early during startup
  }

  return {
    timestamp: Date.now(),
    cpu: {
      usage: cpuUsage,
      model: os.cpus()?.[0]?.model || '',
      cores: os.cpus()?.length || 0,
      load: os.loadavg?.() || [0, 0, 0],
    },
    memory: {
      total: totalMemory,
      free: freeMemory,
      used: usedMemory,
      percent: totalMemory ? Number(((usedMemory / totalMemory) * 100).toFixed(1)) : 0,
    },
    app: {
      cpu: Number(appCpu.toFixed(1)),
      memory: appMemory,
      uptime: process.uptime(),
    },
    system: {
      platform: process.platform,
      arch: process.arch,
      release: os.release(),
      hostname: os.hostname(),
      uptime: os.uptime(),
    },
  }
}

function getVersions() {
  return {
    app: app.getVersion(),
    name: app.getName(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    v8: process.versions.v8,
    platform: process.platform,
    arch: process.arch,
    osRelease: os.release(),
  }
}

export default {
  name: 'service:system',
  apply() {
    ipcMain.handle('get-system-resources', getResources)
    ipcMain.handle('get-system-versions', getVersions)
    ipcMain.handle('open-external', async (_, url) => {
      if (!/^(https?:|mailto:)/i.test(String(url))) {
        throw new Error('Unsupported external URL protocol')
      }

      await shell.openExternal(url)
      return true
    })
  },
}
