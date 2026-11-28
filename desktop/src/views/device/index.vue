<template>
  <div class="page-scroll">
    <div class="page-container">
      <header class="page-header animate-in">
        <div>
          <h1 class="page-title">
            {{ $t('device.page.title') }}
          </h1>
          <p class="page-subtitle">
            {{ $t('device.page.subtitle') }}
          </p>
        </div>
        <div class="toolbar">
          <el-button plain @click="openWirelessDrawer()">
            <template #icon>
              <i class="i-ph-plugs-connected"></i>
            </template>
            {{ $t('device.page.add') }}
          </el-button>
          <el-button type="primary" :loading="loading" @click="handleRefresh">
            <template #icon>
              <i class="i-ph-arrows-clockwise"></i>
            </template>
            {{ $t('device.refresh.name') }}
          </el-button>
        </div>
      </header>

      <section class="device-summary surface-card animate-in">
        <div class="device-summary__item">
          <span class="device-summary__icon is-primary"><i class="i-ph-devices"></i></span>
          <div>
            <strong>{{ deviceList.length }}</strong>
            <span>{{ $t('device.summary.total') }}</span>
          </div>
        </div>
        <div class="device-summary__item">
          <span class="device-summary__icon is-success"><i class="i-ph-device-mobile"></i></span>
          <div>
            <strong>{{ onlineDevices.length }}</strong>
            <span>{{ $t('device.summary.online') }}</span>
          </div>
        </div>
        <div class="device-summary__item">
          <span class="device-summary__icon is-info"><i class="i-ph-wifi-high"></i></span>
          <div>
            <strong>{{ wirelessCount }}</strong>
            <span>{{ $t('device.summary.wireless') }}</span>
          </div>
        </div>
        <div class="device-summary__item">
          <span class="device-summary__icon is-warning"><i class="i-ph-warning-circle"></i></span>
          <div>
            <strong>{{ attentionCount }}</strong>
            <span>{{ $t('device.summary.attention') }}</span>
          </div>
        </div>
      </section>

      <el-alert
        v-if="errorInfo"
        type="error"
        show-icon
        :closable="true"
        class="device-error-alert"
        @close="errorInfo = null"
      >
        <template #title>
          {{ $t(errorInfo.title) }}
        </template>
        <div class="flex items-center gap-3 flex-wrap">
          <span>{{ $t(errorInfo.hint) }}</span>
          <el-button size="small" type="danger" plain @click="handleRefresh">
            {{ $t('device.error.retry') }}
          </el-button>
        </div>
      </el-alert>

      <section class="surface-card surface-card--pad device-toolbar-card animate-in">
        <div class="toolbar">
          <el-input
            v-model="searchText"
            :placeholder="$t('device.search.placeholder')"
            clearable
            class="device-search"
          >
            <template #prefix>
              <i class="i-ph-magnifying-glass"></i>
            </template>
          </el-input>

          <el-select v-model="statusFilter" class="device-status-filter" :placeholder="$t('device.filter.status')">
            <el-option :label="$t('device.filter.all')" value="all"></el-option>
            <el-option :label="$t('device.filter.online')" value="online"></el-option>
            <el-option :label="$t('device.filter.offline')" value="offline"></el-option>
            <el-option :label="$t('device.filter.unauthorized')" value="unauthorized"></el-option>
            <el-option :label="$t('device.filter.wireless')" value="wireless"></el-option>
          </el-select>

          <span class="badge-pill">{{ $t('device.filter.count', { count: filteredList.length }) }}</span>

          <div class="toolbar-spacer"></div>

          <el-checkbox
            v-if="viewMode === 'grid' && filteredList.length"
            :model-value="allSelected"
            @change="toggleSelectAll"
          >
            {{ $t('device.selectAll') }}
          </el-checkbox>

          <div class="segmented-pill">
            <button :class="{ 'is-active': viewMode === 'grid' }" @click="viewMode = 'grid'">
              <i class="i-ph-grid-four"></i>
              {{ $t('device.view.grid') }}
            </button>
            <button :class="{ 'is-active': viewMode === 'table' }" @click="viewMode = 'table'">
              <i class="i-ph-rows"></i>
              {{ $t('device.view.table') }}
            </button>
          </div>
        </div>
      </section>

      <BatchActions
        class="overflow-hidden transition-all"
        :class="batchDevices.length ? 'max-h-14 opacity-100 mb-0' : 'max-h-0 opacity-0 mb-0'"
        :devices="batchDevices"
      />

      <div v-if="viewMode === 'grid'" class="device-grid stagger-children">
        <article
          v-for="row in filteredList"
          :key="row.id"
          class="device-card"
          :class="{ 'is-online': deviceStore.isOnline(row) }"
        >
          <div class="device-card__head">
            <el-checkbox
              :model-value="isCardSelected(row)"
              class="device-card__select"
              @change="toggleCardSelect(row)"
            />

            <div class="device-avatar">
              <i :class="deviceStore.isOnline(row) ? 'i-ph-device-mobile' : 'i-ph-device-mobile-slash'"></i>
            </div>

            <div class="device-card__title">
              <span class="device-card__name">{{ deviceStore.getDisplayName(row) }}</span>
              <span class="device-card__serial mono">{{ row.id }}</span>
            </div>

            <div class="ml-auto flex flex-col items-end gap-1">
              <span class="badge-pill" :class="statusClass(row)">
                <span class="status-dot" :class="statusDot(row)"></span>
                {{ $t(getDictLabel('deviceStatus', row.status)) || '-' }}
              </span>
              <span class="text-[10px] muted">
                {{ row.wifi ? $t('dashboard.device.wireless') : $t('dashboard.device.usb') }}
              </span>
            </div>
          </div>

          <div class="device-card__meta">
            <div class="meta-item">
              <span class="meta-label">{{ $t('dashboard.device.model') }}</span>
              <span class="meta-value">{{ detailOf(row)?.model || row.name || '—' }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">{{ $t('dashboard.device.android') }}</span>
              <span class="meta-value">{{ androidLabel(row) }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">{{ $t('dashboard.device.resolution') }}</span>
              <span class="meta-value">{{ screenLabel(row) }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">{{ row.wifi ? $t('device.card.address') : $t('device.card.connection') }}</span>
              <span class="meta-value">
                {{ row.wifi ? row.id : $t('device.card.usb') }}
              </span>
            </div>
          </div>

          <div v-if="row.status === 'unauthorized'" class="device-card__notice">
            <i class="i-ph-warning-circle"></i>
            {{ $t('device.permission.error') }}
          </div>

          <div class="device-card__actions">
            <MirrorAction
              v-if="['device', 'unauthorized'].includes(row.status)"
              :row="row"
              labeled
            />

            <el-button
              v-else-if="row.status === 'offline' && row.wifi"
              type="primary"
              @click="handleConnect(row.id)"
            >
              <template #icon>
                <i class="i-ph-plugs-connected"></i>
              </template>
              {{ $t('device.wireless.connect.name') }}
            </el-button>

            <template v-if="deviceStore.isOnline(row)">
              <Screenshot v-slot="{ trigger, loading: shotLoading }" :device="row">
                <el-tooltip :content="$t('dashboard.device.screenshot')" placement="top">
                  <el-button circle plain :loading="shotLoading" @click="runWithLog(trigger, 'screenshot', $t('operations.screenshot', { name: deviceStore.getDisplayName(row) }), row.id)">
                    <i class="i-ph-camera"></i>
                  </el-button>
                </el-tooltip>
              </Screenshot>

              <Explorer v-slot="{ trigger }" :device="row">
                <el-tooltip :content="$t('dashboard.device.files')" placement="top">
                  <el-button circle plain @click="runWithLog(trigger, 'file', $t('operations.file', { name: deviceStore.getDisplayName(row) }), row.id)">
                    <i class="i-ph-folder-simple"></i>
                  </el-button>
                </el-tooltip>
              </Explorer>

              <Terminal v-slot="{ trigger }" :device="row">
                <el-tooltip :content="$t('dashboard.device.terminal')" placement="top">
                  <el-button circle plain @click="runWithLog(trigger, 'terminal', $t('operations.terminal', { name: deviceStore.getDisplayName(row) }), row.id)">
                    <i class="i-ph-terminal-window"></i>
                  </el-button>
                </el-tooltip>
              </Terminal>

              <MoreDropdown v-bind="{ row, toggleRowExpansion }" />
            </template>

            <WirelessAction
              v-if="['device', 'unauthorized'].includes(row.status)"
              v-bind="{ row, handleConnect, handleRefresh }"
            />

            <RemoveAction
              v-if="row.status === 'offline'"
              v-bind="{ device: row, handleRefresh }"
            />

            <el-button
              v-if="deviceStore.isOnline(row)"
              text
              class="ml-auto"
              @click="toggleCardControls(row.id)"
            >
              <template #icon>
                <i class="i-ph-sliders-horizontal"></i>
              </template>
              {{ $t('device.control.more') }}
              <i :class="expandedControls[row.id] ? 'i-ph-caret-up' : 'i-ph-caret-down'" class="ml-1"></i>
            </el-button>
          </div>

          <el-collapse-transition>
            <div v-show="expandedControls[row.id]" class="device-card__control">
              <ControlBar :device="row" button-class="!min-w-9 !w-9 !h-9" />
            </div>
          </el-collapse-transition>
        </article>
      </div>

      <div v-else class="surface-card device-table-card">
        <el-table
          ref="tableRef"
          v-loading="loading && !deviceList.length"
          :element-loading-text="$t('common.loading')"
          :data="filteredList"
          style="width: 100%"
          height="62vh"
          row-key="id"
          class="el-table--beautify"
          @selection-change="onSelectionChange"
        >
          <template #empty>
            <AppEmpty v-show="!loading" :sub-title="$t('device.list.empty')"></AppEmpty>
          </template>

          <el-table-column type="selection" width="38"></el-table-column>

          <el-table-column
            :label="$t('device.serial')"
            sortable
            show-overflow-tooltip
            align="left"
            min-width="250"
          >
            <template #default="{ row }">
              <div class="flex items-center gap-2 relative">
                <DevicePopover :key="row.status" :device="row" />
                <div class="flex-none max-w-[75%] truncate">
                  {{ row.id }}
                </div>
                <el-link v-if="row.wifi" type="primary" underline="never" title="WIFI" class="flex-none">
                  <i class="i-bi-wifi"></i>
                </el-link>
              </div>
            </template>
          </el-table-column>

          <el-table-column
            :label="$t('device.name')"
            prop="remark"
            sortable
            show-overflow-tooltip
            align="left"
            min-width="150"
            :filters="remarkFilters"
            :filter-method="remarkFilterMethod"
          >
            <template #default="{ row }">
              <Remark :device="row" />
            </template>
          </el-table-column>

          <el-table-column
            v-slot="{ row }"
            :label="$t('device.status')"
            prop="status"
            align="left"
            sortable
            show-overflow-tooltip
            min-width="150"
            :filters="statusFilters"
            :filter-method="filterMethod"
          >
            <el-tag effect="plain" class="el-tag--plain-text" :type="getDictLabel('deviceStatus', row.status, { labelKey: 'tagType' })">
              <div class="flex items-center">
                <el-tooltip v-if="row.status === 'unauthorized'" :content="$t('device.permission.error')" placement="top">
                  <el-link type="danger" underline="never" icon="WarningFilled" class="mr-1 flex-none"></el-link>
                </el-tooltip>
                <span class="flex-none">{{ $t(getDictLabel('deviceStatus', row.status)) || '-' }}</span>
              </div>
            </el-tag>
          </el-table-column>

          <el-table-column
            v-slot="{ row }"
            :label="$t('common.actions')"
            align="left"
            min-width="180"
          >
            <div class="flex items-center gap-1 !*:ml-0">
              <ConnectAction
                v-if="row.status === 'offline' && row.wifi"
                v-bind="{ device: row, handleConnect }"
              />
              <MirrorAction
                v-if="['device', 'unauthorized'].includes(row.status)"
                v-bind="{ row, toggleRowExpansion }"
              />
              <MoreDropdown v-if="row.status === 'device'" v-bind="{ row, toggleRowExpansion }" />
              <WirelessAction v-if="['device', 'unauthorized'].includes(row.status)" v-bind="{ row, handleConnect, handleRefresh }" />
              <RemoveAction v-if="row.status === 'offline'" v-bind="{ device: row, handleRefresh }" />
            </div>
          </el-table-column>

          <el-table-column type="expand">
            <template #header>
              <el-icon :title="$t('device.control.more')">
                <Operation />
              </el-icon>
            </template>
            <template #default="{ row }">
              <ControlBar :device="row" :swapy-enabled="true" button-class="!min-w-10 !w-4vw !max-w-12" />
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div v-if="viewMode === 'grid' && !filteredList.length && !loading" class="surface-card">
        <div class="empty-state">
          <div class="empty-state__icon">
            <i class="i-ph-device-mobile-slash"></i>
          </div>
          <div class="empty-state__title">
            {{ searchText || statusFilter !== 'all' ? $t('device.empty.filtered') : $t('device.list.empty') }}
          </div>
          <div class="empty-state__hint">
            {{ $t('dashboard.devices.empty.hint') }}
          </div>
          <el-button type="primary" class="mt-2" @click="openWirelessDrawer('pair')">
            <template #icon>
              <i class="i-ph-wifi-high"></i>
            </template>
            {{ $t('dashboard.action.pair') }}
          </el-button>
        </div>
      </div>
    </div>

    <el-drawer
      v-model="wirelessDrawerVisible"
      :title="$t('device.page.connectionCenter')"
      size="520px"
      class="wireless-drawer"
      append-to-body
    >
      <div class="wireless-drawer__hero">
        <span class="app-brand-logo"><i class="i-ph-wifi-high text-2xl"></i></span>
        <div>
          <div class="section-title">
            {{ $t('device.page.connectionCenter') }}
          </div>
          <div class="section-subtitle">
            {{ $t('device.page.connectionHint') }}
          </div>
        </div>
      </div>

      <WirelessGroup :handle-refresh="handleRefresh" @auto-connected="onAutoConnected" />

      <div class="wireless-drawer__tips">
        <div class="info-row !p-2">
          <span class="info-row__icon !h-9 !w-9 !text-base"><i class="i-ph-usb"></i></span>
          <div class="info-row__body">
            <div class="info-row__value !text-xs">
              {{ $t('device.page.tip.usb.title') }}
            </div>
            <div class="info-row__label !normal-case !tracking-normal">
              {{ $t('device.page.tip.usb.hint') }}
            </div>
          </div>
        </div>
        <div class="info-row !p-2">
          <span class="info-row__icon !h-9 !w-9 !text-base"><i class="i-ph-wifi-high"></i></span>
          <div class="info-row__body">
            <div class="info-row__value !text-xs">
              {{ $t('device.page.tip.wifi.title') }}
            </div>
            <div class="info-row__label !normal-case !tracking-normal">
              {{ $t('device.page.tip.wifi.hint') }}
            </div>
          </div>
        </div>
        <div class="info-row !p-2">
          <span class="info-row__icon !h-9 !w-9 !text-base"><i class="i-ph-qr-code"></i></span>
          <div class="info-row__body">
            <div class="info-row__value !text-xs">
              {{ $t('device.page.tip.pair.title') }}
            </div>
            <div class="info-row__label !normal-case !tracking-normal">
              {{ $t('device.page.tip.pair.hint') }}
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { uniqBy } from 'lodash-es'
import { sleep } from '$/utils/index.js'
import { openFloatControl } from '$/utils/device/index.js'

import AppEmpty from '$/components/app-empty/index.vue'
import BatchActions from './components/batch-actions/index.vue'
import ControlBar from '$/components/control-bar/index.vue'
import Explorer from '$/components/control-bar/explorer/index.vue'
import Screenshot from '$/components/control-bar/screenshot/index.vue'
import Terminal from '$/components/control-bar/terminal/index.vue'
import MirrorAction from './components/mirror-action/index.vue'
import MoreDropdown from './components/more-dropdown/index.vue'
import Remark from './components/remark/index.vue'
import WirelessAction from './components/wireless-action/index.vue'
import ConnectAction from './components/connect-action/index.vue'
import RemoveAction from './components/remove-action/index.vue'
import WirelessGroup from './components/wireless-group/index.vue'
import DevicePopover from './components/device-popover/index.vue'

import { getDictLabel } from '$/dicts/helper'
import { deviceStatus } from '$/dicts/index.js'

const route = useRoute()
const deviceStore = useDeviceStore()
const preferenceStore = usePreferenceStore()
const operationsStore = useOperationsStore()

const loading = ref(false)
const searchText = ref('')
const statusFilter = ref('all')
const viewMode = useStorage('device-view-mode', 'grid')
const selectedRows = ref([])
const selectedCards = ref([])
const expandedControls = reactive({})
const wirelessDrawerVisible = ref(false)
const errorInfo = ref(null)
const tableRef = ref(null)

const autoMirroredIds = new Set()
let autoMirrorRunning = false

const deviceList = computed(() => deviceStore.list)
const onlineDevices = computed(() => deviceStore.onlineList)
const wirelessCount = computed(() => deviceStore.wirelessList.length)
const attentionCount = computed(() => deviceList.value.filter(item => ['offline', 'unauthorized'].includes(item.status)).length)

const filteredList = computed(() => {
  const keyword = searchText.value.trim().toLowerCase()
  const value = statusFilter.value

  return deviceList.value
    .filter((item) => {
      if (value === 'online' && !deviceStore.isOnline(item)) {
        return false
      }

      if (value === 'offline' && item.status !== 'offline') {
        return false
      }

      if (value === 'unauthorized' && item.status !== 'unauthorized') {
        return false
      }

      if (value === 'wireless' && !item.wifi) {
        return false
      }

      if (!keyword) {
        return true
      }

      const detail = detailOf(item)

      return [item.id, item.remark, item.name, detail?.model, detail?.brand]
        .filter(Boolean)
        .some(text => String(text).toLowerCase().includes(keyword))
    })
    .sort((a, b) => {
      const onlineDiff = Number(deviceStore.isOnline(b)) - Number(deviceStore.isOnline(a))
      return onlineDiff || String(a.id).localeCompare(String(b.id))
    })
})

const batchDevices = computed(() => viewMode.value === 'table' ? selectedRows.value : selectedCards.value)
const allSelected = computed(() => filteredList.value.length > 0 && selectedCards.value.length === filteredList.value.length)

const statusFilters = computed(() => {
  return deviceStatus
    .map(item => ({
      text: window.t(item.label),
      value: item.value,
    }))
    .filter(item => item.value !== 'emulator')
})

const remarkFilters = computed(() => {
  return uniqBy(
    deviceList.value.map(item => ({
      text: item.remark ?? item.name,
      value: item.remark ?? item.name,
    })),
    'value',
  )
})

function remarkFilterMethod(value, row) {
  return (row.remark || row.name) === value
}

function filterMethod(value, row, column) {
  return row[column.property] === value
}

function detailOf(device) {
  return deviceStore.getDetail(device?.id)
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

function statusDot(device) {
  if (deviceStore.isOnline(device)) {
    return 'is-online'
  }

  if (device.status === 'unauthorized') {
    return 'is-unauthorized'
  }

  return 'is-offline'
}

function statusClass(device) {
  if (deviceStore.isOnline(device)) {
    return 'is-success'
  }

  if (device.status === 'unauthorized') {
    return 'is-warning'
  }

  return ''
}

function isCardSelected(row) {
  return selectedCards.value.some(item => item.id === row.id)
}

function toggleCardSelect(row) {
  if (isCardSelected(row)) {
    selectedCards.value = selectedCards.value.filter(item => item.id !== row.id)
  }
  else {
    selectedCards.value = [...selectedCards.value, row]
  }
}

function toggleSelectAll(value) {
  if (value) {
    selectedCards.value = [...filteredList.value]
  }
  else {
    selectedCards.value = []
  }
}

function onSelectionChange(rows) {
  selectedRows.value = rows
}

function toggleCardControls(id) {
  expandedControls[id] = !expandedControls[id]
}

function toggleRowExpansion(row, expanded) {
  if (expanded) {
    expandedControls[row.id] = true
  }
}

function openWirelessDrawer(action) {
  wirelessDrawerVisible.value = true

  if (action === 'pair') {
    nextTick(() => {
      document.querySelector('.wireless-drawer .el-autocomplete input')?.focus()
    })
  }
}

function describeError(message = '') {
  const value = message.toLowerCase()

  if (value.includes('unauthorized')) {
    return { title: 'device.error.unauthorized.title', hint: 'device.error.unauthorized.hint' }
  }

  if (value.includes('failed to start daemon') || value.includes('cannot connect to daemon')) {
    return { title: 'device.error.daemon.title', hint: 'device.error.daemon.hint' }
  }

  if (value.includes('permission') || value.includes('access denied')) {
    return { title: 'device.error.permission.title', hint: 'device.error.permission.hint' }
  }

  if (value.includes('no devices') || value.includes('device not found') || value.includes('not found')) {
    return { title: 'device.error.offline.title', hint: 'device.error.offline.hint' }
  }

  return { title: 'device.error.unknown.title', hint: 'device.error.unknown.hint' }
}

async function getDeviceData(options = {}) {
  const { unloading = false, retry = 0 } = options

  if (!unloading) {
    loading.value = true
  }

  try {
    await deviceStore.getList()
    errorInfo.value = null

    await Promise.all(
      onlineDevices.value.map(device => deviceStore.getDetails(device.id)),
    )

    autoMirrorNewDevices()
  }
  catch (error) {
    const message = error?.message || error?.cause?.message || ''

    console.warn('Device list fetch error:', message)

    if (message.includes('failed to start daemon') && retry < 2) {
      loading.value = false
      await sleep(600)
      return getDeviceData({ ...options, retry: retry + 1 })
    }

    errorInfo.value = describeError(message)

    operationsStore.add(
      'error',
      window.t(errorInfo.value.title),
      message,
      'error',
    )
  }
  finally {
    loading.value = false
  }
}

async function autoMirrorNewDevices() {
  if (!preferenceStore.data.autoMirror || autoMirrorRunning) {
    return
  }

  autoMirrorRunning = true

  try {
    for (const device of onlineDevices.value) {
      if (autoMirroredIds.has(device.id)) {
        continue
      }

      autoMirroredIds.add(device.id)

      const args = preferenceStore.scrcpyParameter(device.id)
      const label = deviceStore.getDisplayName(device)

      operationsStore.add('mirror', window.t('operations.mirror', { name: label }), device.id)

      try {
        await window.$preload.scrcpy.mirror(device.id, {
          title: deviceStore.getLabel(device, 'mirror'),
          args,
          resolveOnReady: true,
        })
        openFloatControl(toRaw(device))
      }
      catch (error) {
        console.error('autoMirror.error', error)
        operationsStore.add(
          'error',
          window.t('operations.mirror.failed', { name: label }),
          error?.message || String(error),
          'error',
        )
      }

      await sleep(300)
    }
  }
  finally {
    autoMirrorRunning = false
  }
}

async function handleConnect(deviceId) {
  if (!deviceId) {
    return false
  }

  try {
    await window.$preload.adb.connect(deviceId)
    ElMessage.success(window.t('device.wireless.connect.success'))
    operationsStore.add('connect', window.t('operations.reconnect.success', { id: deviceId }), deviceId)
    await sleep()
    await getDeviceData()
    return true
  }
  catch (error) {
    const message = error?.message || error?.cause?.message || String(error)
    ElMessage.warning(message)
    operationsStore.add('error', window.t('device.error.connect.title'), message, 'error')
    errorInfo.value = describeError(message)
    return false
  }
}

async function handleRefresh() {
  loading.value = true
  await getDeviceData({ unloading: true })
  loading.value = false
}

function runWithLog(trigger, type, title, detail) {
  operationsStore.add(type, title, detail)
  return trigger()
}

async function onAdbWatch(type, ret) {
  if (ret && ret.id) {
    await sleep(1000)
    getDeviceData()
  }

  if (type === 'remove' && ret?.id) {
    autoMirroredIds.delete(ret.id)
  }
}

function onAutoConnected() {}

function handleOpenPairing() {
  openWirelessDrawer('pair')
}

let adbWatchActive = false

onMounted(async () => {
  await getDeviceData()

  try {
    adbWatchActive = await window.$preload.adb.watch(onAdbWatch)
  }
  catch (error) {
    console.warn('device.watch.error', error?.message || error)
  }

  deviceStore.reconnectOfflineDevices().catch(() => {})
  window.addEventListener('escrcpy:open-pairing', handleOpenPairing)

  if (route.query.action === 'pair') {
    openWirelessDrawer('pair')
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('escrcpy:open-pairing', handleOpenPairing)

  if (adbWatchActive) {
    adbWatchActive = false
    window.$preload.adb.unwatch()
  }
})

onActivated(() => {
  getDeviceData()
})
</script>

<style lang="postcss" scoped>
.device-search {
  width: min(320px, 100%);
}

.device-status-filter {
  width: 150px;
}

.device-table-card {
  padding: 8px;
  overflow: hidden;
}

.device-card__select {
  margin-inline-end: 2px;
}

.device-card__notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 10px;
  font-size: 11px;
  color: var(--app-warning);
  background: color-mix(in srgb, var(--app-warning) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--app-warning) 20%, transparent);
}

.device-card__control {
  margin: 0 -18px -18px;
  border-top: 1px solid var(--app-border);
  overflow: hidden;
}

.device-card__control :deep(.bg-primary-100) {
  background: var(--app-surface-muted);
}

.wireless-drawer__hero {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 4px 0 18px;
}

.wireless-drawer__tips {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--app-border);
}

.wireless-drawer :deep(.flex.items-center.flex-none) {
  flex-wrap: wrap;
  gap: 10px;
}

.wireless-drawer :deep(.w-72) {
  width: 100%;
}

:deep() {
  .el-table {
    --el-empty-image-width: 24vh;

    .el-table__row .cell {
      @apply !py-1;
    }

    .el-table__expanded-cell {
      @apply !py-0;
    }
  }
}
</style>
