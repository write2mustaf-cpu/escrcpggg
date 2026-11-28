<template>
  <div class="page-scroll">
    <div class="page-container">
      <section class="dashboard-hero surface-card animate-in">
        <div class="dashboard-hero__glow"></div>
        <div class="dashboard-hero__content">
          <div class="badge-pill is-success">
            <span class="status-dot" :class="onlineCount ? 'is-online' : ''"></span>
            {{ onlineCount ? $t('dashboard.hero.connected', { count: onlineCount }) : $t('dashboard.hero.idle') }}
          </div>
          <h1 class="dashboard-hero__title">
            {{ greeting }} <span>{{ $t('dashboard.hero.welcome') }}</span>
          </h1>
          <p class="dashboard-hero__text">
            {{ $t('dashboard.hero.description') }}
          </p>
          <div class="toolbar mt-5">
            <el-button type="primary" :loading="mirrorAction.loading" :disabled="!onlineDevices.length" @click="mirrorAll">
              <template #icon>
                <i class="i-ph-monitor-play"></i>
              </template>
              {{ $t('dashboard.action.mirrorAll') }}
            </el-button>
            <el-button :loading="loading" @click="refreshAll">
              <template #icon>
                <i class="i-ph-arrows-clockwise"></i>
              </template>
              {{ $t('common.refresh') }}
            </el-button>
            <el-button plain @click="goDevices('pair')">
              <template #icon>
                <i class="i-ph-wifi-high"></i>
              </template>
              {{ $t('dashboard.action.pair') }}
            </el-button>
            <el-button text @click="goDevices()">
              <template #icon>
                <i class="i-ph-plus-circle"></i>
              </template>
              {{ $t('dashboard.action.manage') }}
            </el-button>
          </div>
        </div>
        <div class="dashboard-hero__visual">
          <div class="hero-orbit">
            <span class="hero-orbit__ring"></span>
            <span class="hero-orbit__ring hero-orbit__ring--2"></span>
            <span class="hero-orbit__core">
              <i class="i-ph-device-mobile"></i>
              <strong>{{ onlineCount }}</strong>
              <small>{{ $t('dashboard.hero.online') }}</small>
            </span>
            <span class="hero-orbit__dot hero-orbit__dot--1"></span>
            <span class="hero-orbit__dot hero-orbit__dot--2"></span>
            <span class="hero-orbit__dot hero-orbit__dot--3"></span>
          </div>
        </div>
      </section>

      <section class="stat-grid stagger-children">
        <article class="stat-card" style="--stat-color: #0f8c79">
          <span class="stat-icon"><i class="i-ph-device-mobile-camera"></i></span>
          <div>
            <div class="stat-value">
              {{ onlineCount }}
            </div>
            <div class="stat-label">
              {{ $t('dashboard.stats.online') }}
            </div>
          </div>
          <span class="stat-trend">{{ devices.length }} {{ $t('dashboard.stats.total') }}</span>
        </article>

        <article class="stat-card" style="--stat-color: #0ea5e9">
          <span class="stat-icon"><i class="i-ph-wifi-high"></i></span>
          <div>
            <div class="stat-value">
              {{ wirelessCount }}
            </div>
            <div class="stat-label">
              {{ $t('dashboard.stats.wireless') }}
            </div>
          </div>
          <span class="stat-trend">{{ devices.length }} {{ $t('dashboard.stats.known') }}</span>
        </article>

        <article class="stat-card" style="--stat-color: #8b5cf6">
          <span class="stat-icon"><i class="i-ph-monitor-play"></i></span>
          <div>
            <div class="stat-value">
              {{ sessionsStore.count }}
            </div>
            <div class="stat-label">
              {{ $t('dashboard.stats.sessions') }}
            </div>
          </div>
          <span class="stat-trend">{{ sessionsStore.count ? $t('dashboard.stats.live') : '—' }}</span>
        </article>

        <article class="stat-card" style="--stat-color: #d9a441">
          <span class="stat-icon"><i class="i-ph-activity"></i></span>
          <div>
            <div class="stat-value">
              {{ operationsStore.todayCount }}
            </div>
            <div class="stat-label">
              {{ $t('dashboard.stats.operations') }}
            </div>
          </div>
          <span class="stat-trend">{{ operationsStore.list.length }} {{ $t('dashboard.stats.total') }}</span>
        </article>
      </section>

      <section class="dashboard-split">
        <div class="surface-card surface-card--pad">
          <div class="section-heading">
            <div>
              <div class="section-title">
                <span class="section-icon"><i class="i-ph-device-mobile"></i></span>
                {{ $t('dashboard.devices.title') }}
              </div>
              <div class="section-subtitle mt-1">
                {{ $t('dashboard.devices.subtitle') }}
              </div>
            </div>
            <div class="toolbar">
              <el-button text circle :title="$t('common.refresh')" :loading="loading" @click="refreshAll">
                <i class="i-ph-arrows-clockwise"></i>
              </el-button>
              <el-button text @click="goDevices()">
                {{ $t('dashboard.devices.manage') }}
              </el-button>
            </div>
          </div>

          <div v-if="!onlineDevices.length" class="empty-state">
            <div class="empty-state__icon">
              <i class="i-ph-usb"></i>
            </div>
            <div class="empty-state__title">
              {{ $t('dashboard.devices.empty.title') }}
            </div>
            <div class="empty-state__hint">
              {{ $t('dashboard.devices.empty.hint') }}
            </div>
            <div class="toolbar mt-3">
              <el-button type="primary" @click="goDevices()">
                <template #icon>
                  <i class="i-ph-plugs-connected"></i>
                </template>
                {{ $t('dashboard.devices.empty.action') }}
              </el-button>
              <el-button plain @click="goDevices('pair')">
                {{ $t('dashboard.action.pair') }}
              </el-button>
            </div>
          </div>

          <div v-else class="device-grid stagger-children">
            <article
              v-for="device in onlineDevices"
              :key="device.id"
              class="device-card is-online"
            >
              <div class="device-card__head">
                <div class="device-avatar">
                  <i class="i-ph-device-mobile"></i>
                </div>
                <div class="device-card__title">
                  <span class="device-card__name">{{ deviceStore.getDisplayName(device) }}</span>
                  <span class="device-card__serial mono">{{ device.id }}</span>
                </div>
                <div class="ml-auto flex flex-col items-end gap-1">
                  <span class="badge-pill is-success">
                    <span class="status-dot is-online"></span>
                    {{ $t('dashboard.device.status.online') }}
                  </span>
                  <span class="text-[10px] muted">{{ device.wifi ? $t('dashboard.device.wireless') : $t('dashboard.device.usb') }}</span>
                </div>
              </div>

              <div class="device-card__meta">
                <div class="meta-item">
                  <span class="meta-label">{{ $t('dashboard.device.model') }}</span>
                  <span class="meta-value">{{ detailOf(device)?.model || device.name || '—' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">{{ $t('dashboard.device.android') }}</span>
                  <span class="meta-value">{{ androidLabel(device) }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">{{ $t('dashboard.device.resolution') }}</span>
                  <span class="meta-value">{{ screenLabel(device) }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">{{ $t('dashboard.device.battery') }}</span>
                  <span class="meta-value flex items-center gap-1">
                    <i :class="batteryIcon(device)"></i>
                    {{ batteryLabel(device) }}
                  </span>
                </div>
              </div>

              <div class="device-card__actions">
                <el-button type="primary" size="small" @click="mirrorDevice(device)">
                  <template #icon>
                    <i class="i-ph-monitor-play"></i>
                  </template>
                  {{ $t('dashboard.device.mirror') }}
                </el-button>
                <el-tooltip :content="$t('dashboard.device.screenshot')" placement="top">
                  <el-button circle size="small" plain @click="screenshotDevice(device)">
                    <i class="i-ph-camera"></i>
                  </el-button>
                </el-tooltip>
                <el-tooltip :content="$t('dashboard.device.files')" placement="top">
                  <el-button circle size="small" plain @click="openExplorer(device)">
                    <i class="i-ph-folder-simple"></i>
                  </el-button>
                </el-tooltip>
                <el-tooltip :content="$t('dashboard.device.terminal')" placement="top">
                  <el-button circle size="small" plain @click="openTerminal(device)">
                    <i class="i-ph-terminal-window"></i>
                  </el-button>
                </el-tooltip>
                <el-dropdown trigger="click" @command="command => handleDeviceCommand(command, device)">
                  <el-button circle size="small" plain>
                    <i class="i-ph-dots-three"></i>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="install">
                        <i class="i-ph-package mr-2"></i>{{ $t('dashboard.device.install') }}
                      </el-dropdown-item>
                      <el-dropdown-item command="reconnect" :disabled="!device.wifi">
                        <i class="i-ph-plugs mr-2"></i>{{ $t('dashboard.device.reconnect') }}
                      </el-dropdown-item>
                      <el-dropdown-item command="stop" :disabled="!sessionFor(device)" divided>
                        <i class="i-ph-stop-circle mr-2"></i>{{ $t('dashboard.device.stopSession') }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
                <span v-if="sessionFor(device)" class="badge-pill is-info ml-auto">
                  <i class="i-ph-record-fill"></i>
                  {{ sessionUptime(sessionFor(device)) }}
                </span>
              </div>
            </article>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div class="section-title">
                <span class="section-icon"><i class="i-ph-cpu"></i></span>
                {{ $t('dashboard.system.title') }}
              </div>
              <span class="badge-pill">{{ systemStore.resources.system.platform || '—' }}</span>
            </div>

            <div class="meter-row">
              <div class="meter-head">
                <span><i class="i-ph-cpu mr-1"></i>{{ $t('dashboard.system.cpu') }}</span>
                <strong class="numeric">{{ systemStore.cpuUsage.toFixed(1) }}%</strong>
              </div>
              <div class="meter">
                <div class="meter__fill" :class="{ 'is-warning': systemStore.cpuUsage > 75, 'is-danger': systemStore.cpuUsage > 90 }" :style="{ width: `${Math.min(systemStore.cpuUsage, 100)}%` }"></div>
              </div>
            </div>

            <div class="meter-row">
              <div class="meter-head">
                <span><i class="i-ph-memory mr-1"></i>{{ $t('dashboard.system.memory') }}</span>
                <strong class="numeric">{{ formatBytes(systemStore.resources.memory.used) }} / {{ formatBytes(systemStore.resources.memory.total) }}</strong>
              </div>
              <div class="meter">
                <div class="meter__fill" :class="{ 'is-warning': systemStore.memoryPercent > 80, 'is-danger': systemStore.memoryPercent > 92 }" :style="{ width: `${Math.min(systemStore.memoryPercent, 100)}%` }"></div>
              </div>
            </div>

            <div class="system-facts">
              <div class="system-fact">
                <span>{{ $t('dashboard.system.appMemory') }}</span>
                <strong class="numeric">{{ systemStore.appMemoryMb }} MB</strong>
              </div>
              <div class="system-fact">
                <span>{{ $t('dashboard.system.cores') }}</span>
                <strong class="numeric">{{ systemStore.resources.cpu.cores }}</strong>
              </div>
              <div class="system-fact">
                <span>{{ $t('dashboard.system.knownDevices') }}</span>
                <strong>{{ devices.length }}</strong>
              </div>
            </div>

            <el-button class="w-full mt-1" text @click="refreshResources">
              <template #icon>
                <i class="i-ph-arrows-clockwise"></i>
              </template>
              {{ $t('dashboard.system.refresh') }}
            </el-button>
          </div>

          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div class="section-title">
                <span class="section-icon"><i class="i-ph-lightning"></i></span>
                {{ $t('dashboard.quick.title') }}
              </div>
            </div>

            <div class="quick-grid">
              <button class="action-tile" @click="quickInstall">
                <span class="action-tile__icon"><i class="i-ph-package"></i></span>
                <span class="action-tile__title">{{ $t('dashboard.quick.install') }}</span>
                <span class="action-tile__hint">{{ $t('dashboard.quick.install.hint') }}</span>
              </button>
              <button class="action-tile" @click="quickExplorer">
                <span class="action-tile__icon"><i class="i-ph-folder-simple"></i></span>
                <span class="action-tile__title">{{ $t('dashboard.quick.files') }}</span>
                <span class="action-tile__hint">{{ $t('dashboard.quick.files.hint') }}</span>
              </button>
              <button class="action-tile" @click="quickScreenshot">
                <span class="action-tile__icon"><i class="i-ph-camera"></i></span>
                <span class="action-tile__title">{{ $t('dashboard.quick.screenshot') }}</span>
                <span class="action-tile__hint">{{ $t('dashboard.quick.screenshot.hint') }}</span>
              </button>
              <button class="action-tile" @click="quickTerminal">
                <span class="action-tile__icon"><i class="i-ph-terminal-window"></i></span>
                <span class="action-tile__title">{{ $t('dashboard.quick.terminal') }}</span>
                <span class="action-tile__hint">{{ $t('dashboard.quick.terminal.hint') }}</span>
              </button>
              <button class="action-tile" @click="goDevices('pair')">
                <span class="action-tile__icon"><i class="i-ph-wifi-high"></i></span>
                <span class="action-tile__title">{{ $t('dashboard.quick.pair') }}</span>
                <span class="action-tile__hint">{{ $t('dashboard.quick.pair.hint') }}</span>
              </button>
              <button class="action-tile" @click="router.push('/preference')">
                <span class="action-tile__icon"><i class="i-ph-sliders-horizontal"></i></span>
                <span class="action-tile__title">{{ $t('dashboard.quick.settings') }}</span>
                <span class="action-tile__hint">{{ $t('dashboard.quick.settings.hint') }}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="dashboard-lower">
        <div class="surface-card surface-card--pad">
          <div class="section-heading">
            <div>
              <div class="section-title">
                <span class="section-icon"><i class="i-ph-clock-counter-clockwise"></i></span>
                {{ $t('dashboard.operations.title') }}
              </div>
              <div class="section-subtitle mt-1">
                {{ $t('dashboard.operations.subtitle') }}
              </div>
            </div>
            <div class="flex items-center gap-1">
              <el-button
                v-if="operationsStore.list.length > operationsStore.recent.length"
                text
                size="small"
                @click="showAllOperations = !showAllOperations"
              >
                {{ showAllOperations ? $t('dashboard.operations.showLess') : $t('dashboard.operations.viewAll', { count: operationsStore.list.length }) }}
              </el-button>
              <el-button v-if="operationsStore.list.length" text size="small" @click="clearOperations">
                {{ $t('dashboard.operations.clear') }}
              </el-button>
            </div>
          </div>

          <div v-if="!operationsStore.recent.length" class="empty-state !py-8">
            <div class="empty-state__icon !h-16 !w-16 !text-2xl">
              <i class="i-ph-notepad"></i>
            </div>
            <div class="empty-state__title !text-sm">
              {{ $t('dashboard.operations.empty.title') }}
            </div>
            <div class="empty-state__hint">
              {{ $t('dashboard.operations.empty.hint') }}
            </div>
          </div>

          <div v-else class="feed" :class="{ 'feed--scroll': showAllOperations }">
            <div v-for="item in visibleOperations" :key="item.id" class="feed-item">
              <span class="feed-icon" :class="item.tone === 'danger' ? 'is-danger' : item.tone === 'warning' ? 'is-warning' : ''">
                <i :class="item.icon"></i>
              </span>
              <div class="feed-body">
                <div class="feed-title">
                  {{ item.title }}
                </div>
                <div class="feed-meta">
                  {{ formatTime(item.time) }}
                  <span v-if="item.detail"> · {{ item.detail }}</span>
                </div>
              </div>
              <span class="badge-pill" :class="item.status === 'error' ? 'is-danger' : item.status === 'warning' ? 'is-warning' : 'is-success'">
                {{ $t(`dashboard.operations.status.${item.status}`) }}
              </span>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div>
                <div class="section-title">
                  <span class="section-icon"><i class="i-ph-monitor-play"></i></span>
                  {{ $t('dashboard.sessions.title') }}
                </div>
                <div class="section-subtitle mt-1">
                  {{ $t('dashboard.sessions.subtitle') }}
                </div>
              </div>
              <el-button v-if="sessionsStore.count" text size="small" type="danger" @click="stopAllSessions">
                {{ $t('dashboard.sessions.stopAll') }}
              </el-button>
            </div>

            <div v-if="!sessionsStore.list.length" class="empty-state !py-7">
              <div class="empty-state__icon !h-14 !w-14 !text-xl">
                <i class="i-ph-monitor"></i>
              </div>
              <div class="empty-state__title !text-sm">
                {{ $t('dashboard.sessions.empty.title') }}
              </div>
              <div class="empty-state__hint">
                {{ $t('dashboard.sessions.empty.hint') }}
              </div>
            </div>

            <div v-else class="feed">
              <div v-for="session in sessionsStore.list" :key="session.pid" class="feed-item">
                <span class="feed-icon"><i :class="session.type === 'record' ? 'i-ph-record' : 'i-ph-monitor-play'"></i></span>
                <div class="feed-body">
                  <div class="feed-title">
                    {{ session.title || session.serial }}
                  </div>
                  <div class="feed-meta">
                    {{ session.type === 'record' ? $t('dashboard.sessions.type.record') : $t('dashboard.sessions.type.mirror') }}
                    · {{ sessionUptime(session) }} · PID {{ session.pid }}
                  </div>
                </div>
                <el-button circle size="small" text type="danger" :title="$t('dashboard.sessions.stop')" @click="stopSession(session)">
                  <i class="i-ph-stop"></i>
                </el-button>
              </div>
            </div>
          </div>

          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div>
                <div class="section-title">
                  <span class="section-icon"><i class="i-ph-devices"></i></span>
                  {{ $t('dashboard.known.title') }}
                </div>
                <div class="section-subtitle mt-1">
                  {{ $t('dashboard.known.subtitle') }}
                </div>
              </div>
              <span class="badge-pill">{{ devices.length }}</span>
            </div>

            <div v-if="!devices.length" class="empty-state !py-6">
              <div class="empty-state__title !text-sm">
                {{ $t('dashboard.known.empty') }}
              </div>
            </div>

            <div v-else class="info-list">
              <div v-for="device in knownDevices" :key="device.id" class="info-row !py-2.5">
                <span class="info-row__icon !h-9 !w-9 !text-base">
                  <i :class="deviceStore.isOnline(device) ? 'i-ph-device-mobile' : 'i-ph-device-mobile-slash'"></i>
                </span>
                <div class="info-row__body">
                  <div class="info-row__value !text-xs">
                    {{ deviceStore.getDisplayName(device) }}
                  </div>
                  <div class="info-row__label !normal-case !tracking-normal">
                    {{ device.id }}
                  </div>
                </div>
                <span class="badge-pill" :class="deviceStatusClass(device)">
                  {{ $t(`dashboard.known.status.${deviceStatusKey(device)}`) }}
                </span>
                <el-button
                  v-if="!deviceStore.isOnline(device) && device.wifi"
                  circle
                  size="small"
                  text
                  :title="$t('dashboard.known.reconnect')"
                  @click="reconnectDevice(device)"
                >
                  <i class="i-ph-plugs-connected"></i>
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import dayjs from 'dayjs'

const router = useRouter()
const deviceStore = useDeviceStore()
const sessionsStore = useSessionsStore()
const systemStore = useSystemStore()
const operationsStore = useOperationsStore()
const showAllOperations = ref(false)
const visibleOperations = computed(() => (showAllOperations.value ? operationsStore.list : operationsStore.recent))

const mirrorAction = useMirrorAction()
const screenshotAction = useScreenshotAction()
const installAction = useInstallAction()

const loading = ref(false)
let refreshing = false

const devices = computed(() => deviceStore.list)
const onlineDevices = computed(() => deviceStore.onlineList)
const onlineCount = computed(() => onlineDevices.value.length)
const wirelessCount = computed(() => deviceStore.wirelessList.length)
const knownDevices = computed(() => devices.value.slice(0, 8))

const greetingHour = ref(dayjs().hour())
const greeting = computed(() => {
  const hour = greetingHour.value

  if (hour < 12) {
    return window.t('dashboard.greeting.morning')
  }

  if (hour < 18) {
    return window.t('dashboard.greeting.afternoon')
  }

  return window.t('dashboard.greeting.evening')
})

function detailOf(device) {
  return deviceStore.getDetail(device.id)
}

function androidLabel(device) {
  const detail = detailOf(device)

  if (!detail?.androidVersion) {
    return '—'
  }

  return detail.androidVersion + (detail.sdk ? ` (API ${detail.sdk})` : '')
}

function screenLabel(device) {
  const screen = detailOf(device)?.screen

  if (!screen?.width || !screen?.height) {
    return '—'
  }

  return `${screen.width} × ${screen.height}`
}

function batteryLabel(device) {
  const battery = detailOf(device)?.battery

  if (!battery || typeof battery.batteryPercentage !== 'number' || !battery.batteryPercentage) {
    return '—'
  }

  return `${battery.batteryPercentage}%`
}

function batteryIcon(device) {
  const battery = detailOf(device)?.battery

  if (battery?.isCharging) {
    return 'i-ph-battery-charging'
  }

  return 'i-ph-battery-full'
}

function deviceStatusKey(device) {
  if (deviceStore.isOnline(device)) {
    return 'online'
  }

  if (device.status === 'unauthorized') {
    return 'unauthorized'
  }

  return 'offline'
}

function deviceStatusClass(device) {
  const key = deviceStatusKey(device)

  if (key === 'online') {
    return 'is-success'
  }

  if (key === 'unauthorized') {
    return 'is-warning'
  }

  return ''
}

function sessionFor(device) {
  return sessionsStore.activeFor(device.id)[0] || null
}

function sessionUptime(session) {
  if (!session?.startedAt) {
    return ''
  }

  const seconds = Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000))
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)

  if (hours) {
    return `${hours}h ${minutes % 60}m`
  }

  return `${minutes}m ${seconds % 60}s`
}

function formatTime(value) {
  return dayjs(value).format('HH:mm:ss')
}

function formatBytes(value) {
  if (!value) {
    return '0 GB'
  }

  return `${(value / 1024 / 1024 / 1024).toFixed(1)} GB`
}

function goDevices(action) {
  router.push(action ? `/device?action=${action}` : '/device')
}

async function refreshAll() {
  if (refreshing) {
    return
  }

  refreshing = true
  loading.value = true

  try {
    await deviceStore.getList()
    await Promise.all([
      sessionsStore.refresh(),
      systemStore.refresh(),
      ...onlineDevices.value.map(device => deviceStore.getDetails(device.id)),
    ])
  }
  finally {
    refreshing = false
    loading.value = false
  }
}

async function refreshResources() {
  await systemStore.refresh()
}

function firstOnline() {
  const device = onlineDevices.value[0]

  if (!device) {
    ElMessage.warning(window.t('dashboard.noDevice'))
    return null
  }

  return device
}

async function mirrorDevice(device) {
  operationsStore.add(
    'mirror',
    window.t('operations.mirror', { name: deviceStore.getDisplayName(device) }),
    device.id,
  )
  await mirrorAction.invoke(device)
  await sessionsStore.refresh()
}

async function mirrorAll() {
  if (!onlineDevices.value.length) {
    return
  }

  operationsStore.add(
    'mirror',
    window.t('operations.mirrorAll', { count: onlineDevices.value.length }),
    '',
  )
  await mirrorAction.invoke(onlineDevices.value.map(device => toRaw(device)))
  await sessionsStore.refresh()
}

async function screenshotDevice(device) {
  await screenshotAction.invoke(toRaw(device))
}

function openExplorer(device) {
  operationsStore.add(
    'file',
    window.t('operations.file', { name: deviceStore.getDisplayName(device) }),
    device.id,
  )
  window.$preload.win.open('pages/explorer', {
    device: toRaw(device),
    instanceId: device.id,
  })
}

function openTerminal(device) {
  operationsStore.add(
    'terminal',
    window.t('operations.terminal', { name: deviceStore.getDisplayName(device) }),
    device.id,
  )
  window.$preload.win.open('pages/terminal', {
    title: 'terminal.command.name',
    type: 'device',
    device: toRaw(device),
    instanceId: device.id,
  })
}

async function handleDeviceCommand(command, device) {
  if (command === 'install') {
    await installAction.invoke(toRaw(device))
    return
  }

  if (command === 'reconnect') {
    await reconnectDevice(device)
    return
  }

  if (command === 'stop') {
    const session = sessionFor(device)

    if (session) {
      await sessionsStore.stop(device.id)
      operationsStore.add('disconnect', window.t('operations.stopSession', { name: deviceStore.getDisplayName(device) }), device.id, 'warning')
    }
  }
}

async function reconnectDevice(device) {
  const success = await deviceStore.reconnect(device.id, { silent: false })

  if (success) {
    ElMessage.success(window.t('dashboard.known.reconnected', { name: deviceStore.getDisplayName(device) }))
    await refreshAll()
  }
}

async function stopSession(session) {
  await sessionsStore.stop(session.serial)
  operationsStore.add('disconnect', window.t('operations.stopSession', { name: session.title || session.serial }), session.serial, 'warning')
}

async function stopAllSessions() {
  const count = await sessionsStore.stopAll()
  operationsStore.add('disconnect', window.t('operations.stopAllSessions', { count }), '', 'warning')
  ElMessage.success(window.t('dashboard.sessions.stopped', { count }))
}

function clearOperations() {
  operationsStore.clear()
  ElMessage.success(window.t('dashboard.operations.cleared'))
}

async function quickInstall() {
  const device = firstOnline()
  if (!device)
    return
  await handleDeviceCommand('install', device)
}

function quickExplorer() {
  const device = firstOnline()
  if (!device)
    return
  openExplorer(device)
}

async function quickScreenshot() {
  const device = firstOnline()
  if (!device)
    return
  await screenshotDevice(device)
}

function quickTerminal() {
  const device = firstOnline()
  if (!device)
    return
  openTerminal(device)
}

let polling = false

const { pause: pauseRefresh } = useIntervalFn(async () => {
  if (document.hidden || polling || refreshing) {
    return
  }

  polling = true

  try {
    await deviceStore.getList().catch(() => {})
    await sessionsStore.refresh().catch(() => {})
  }
  finally {
    polling = false
  }
}, 15000)

onMounted(async () => {
  await refreshAll()
  systemStore.startPolling()
})

onBeforeUnmount(() => {
  pauseRefresh()
  systemStore.stopPolling()
})
</script>
