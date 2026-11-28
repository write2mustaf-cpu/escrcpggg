<template>
  <div class="page-scroll">
    <div class="page-container">
      <header class="page-header animate-in">
        <div>
          <h1 class="page-title">
            {{ $t('preferences.page.title') }}
          </h1>
          <p class="page-subtitle">
            {{ $t('preferences.page.subtitle') }}
          </p>
        </div>

        <div class="toolbar">
          <span class="badge-pill" :class="saveState === 'saved' ? 'is-success' : ''">
            <i :class="saveState === 'saving' ? 'i-ph-circle-notch animate-spin' : 'i-ph-check-circle'"></i>
            {{ saveState === 'saving' ? $t('preferences.page.saving') : $t('preferences.page.saved') }}
          </span>

          <ScopeSelect
            v-model="deviceScope"
            @change="onScopeChange"
            @device-change="onDeviceChange"
          />

          <el-tooltip :content="$t('common.import')" placement="top">
            <el-button plain circle @click="handleImport">
              <i class="i-ph-upload-simple"></i>
            </el-button>
          </el-tooltip>

          <el-tooltip :content="$t('common.export')" placement="top">
            <el-button plain circle @click="handleExport">
              <i class="i-ph-download-simple"></i>
            </el-button>
          </el-tooltip>

          <el-tooltip :content="$t('preferences.config.edit.name')" placement="top">
            <el-button plain circle @click="handleEdit">
              <i class="i-ph-pencil-simple"></i>
            </el-button>
          </el-tooltip>

          <el-tooltip :content="$t('preferences.config.reset.name')" placement="top">
            <el-button plain circle @click="handleReset">
              <i class="i-ph-arrow-counter-clockwise"></i>
            </el-button>
          </el-tooltip>
        </div>
      </header>

      <div class="settings-layout animate-in">
        <aside class="settings-nav">
          <div class="settings-nav__title">
            {{ $t('preferences.page.categories') }}
          </div>

          <button
            v-for="section in sections"
            :key="section.key"
            class="settings-nav-item"
            :class="{ 'is-active': activeSection === section.key }"
            @click="activeSection = section.key"
          >
            <i :class="section.icon"></i>
            <span class="settings-nav-item__label">{{ $t(section.label) }}</span>
            <span v-if="section.badge" class="settings-nav-item__badge">{{ section.badge }}</span>
          </button>

          <div class="settings-nav__divider"></div>

          <button class="settings-nav-item" @click="router.push('/about')">
            <i class="i-ph-info"></i>
            <span class="settings-nav-item__label">{{ $t('nav.about') }}</span>
            <i class="i-ph-arrow-up-right ml-auto opacity-50"></i>
          </button>
        </aside>

        <div class="settings-panel">
          <ShortcutSettings v-if="activeSection === 'shortcuts'" />

          <template v-else>
            <PreferenceForm
              v-model="preferenceData"
              class="settings-preference-form"
              v-bind="{
                deviceScope,
                activeSection,
                hideTabs: true,
              }"
            />

            <div v-if="activeSection === 'common'" class="surface-card surface-card--pad settings-data-card">
              <div class="section-heading">
                <div>
                  <div class="section-title">
                    <span class="section-icon"><i class="i-ph-database"></i></span>
                    {{ $t('preferences.page.data.title') }}
                  </div>
                  <div class="section-subtitle mt-1">
                    {{ $t('preferences.page.data.subtitle') }}
                  </div>
                </div>
              </div>

              <div class="quick-grid">
                <button class="action-tile" @click="handleExport">
                  <span class="action-tile__icon"><i class="i-ph-download-simple"></i></span>
                  <span class="action-tile__title">{{ $t('preferences.page.data.export') }}</span>
                  <span class="action-tile__hint">{{ $t('preferences.page.data.export.hint') }}</span>
                </button>

                <button class="action-tile" @click="handleImport">
                  <span class="action-tile__icon"><i class="i-ph-upload-simple"></i></span>
                  <span class="action-tile__title">{{ $t('preferences.page.data.import') }}</span>
                  <span class="action-tile__hint">{{ $t('preferences.page.data.import.hint') }}</span>
                </button>

                <button class="action-tile" @click="handleEdit">
                  <span class="action-tile__icon"><i class="i-ph-pencil-simple"></i></span>
                  <span class="action-tile__title">{{ $t('preferences.page.data.edit') }}</span>
                  <span class="action-tile__hint">{{ $t('preferences.page.data.edit.hint') }}</span>
                </button>

                <button class="action-tile" @click="handleReset">
                  <span class="action-tile__icon"><i class="i-ph-arrow-counter-clockwise"></i></span>
                  <span class="action-tile__title">{{ $t('preferences.page.data.reset') }}</span>
                  <span class="action-tile__hint">{{ $t('preferences.page.data.reset.hint') }}</span>
                </button>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { debounce } from 'lodash-es'

import PreferenceForm from '$/components/preference-form/index.vue'
import ScopeSelect from './components/scope-select/index.vue'
import ShortcutSettings from './components/shortcut-settings/index.vue'

const router = useRouter()
const preferenceStore = usePreferenceStore()
const themeStore = useThemeStore()
const operationsStore = useOperationsStore()
const shortcutsStore = useShortcutsStore()

const configFile = useConfigFile()

const activeSection = useStorage('settings-active-section', 'common')
const saveState = ref('saved')
let saveTimer = null

const preferenceData = computed({
  get() {
    return preferenceStore.data
  },
  set(value) {
    preferenceStore.data = value
  },
})

const deviceScope = computed({
  get() {
    return preferenceStore.deviceScope
  },
  set(value) {
    preferenceStore.setScope(value)
  },
})

const sectionIcons = {
  common: 'i-ph-sliders-horizontal',
  video: 'i-ph-film-strip',
  device: 'i-ph-device-mobile',
  window: 'i-ph-app-window',
  launch: 'i-ph-rocket-launch',
  audio: 'i-ph-speaker-high',
  record: 'i-ph-record',
  input: 'i-ph-keyboard',
  camera: 'i-ph-camera',
}

const sections = computed(() => {
  const list = Object.entries(preferenceStore.model).map(([key, item]) => ({
    key,
    label: item.label,
    icon: sectionIcons[key] || 'i-ph-sliders',
  }))

  list.push({
    key: 'shortcuts',
    label: 'shortcuts.title',
    icon: 'i-ph-command',
    badge: Object.values(shortcutsStore.config).filter(Boolean).length || '',
  })

  return list
})

function onDeviceChange(options) {
  const hasCurrentScope = options.some(item => item.value === deviceScope.value)

  if (hasCurrentScope) {
    return false
  }

  deviceScope.value = 'global'
}

function onScopeChange(value) {
  deviceScope.value = value
}

async function handleReset() {
  try {
    await ElMessageBox.confirm(window.t('preferences.config.reset.tips'), window.t('common.tips'), {
      type: 'warning',
    })
  }
  catch {
    return false
  }

  preferenceStore.reset(deviceScope.value)
  operationsStore.add('settings', window.t('operations.settingsReset'), deviceScope.value)
  ElMessage.success(window.t('preferences.page.reset.done'))
}

async function handleImport() {
  configFile.importConfig({
    onSuccess: () => {
      preferenceStore.init()
      operationsStore.add('settings', window.t('operations.settingsImport'), '')
      ElMessage.success(window.t('preferences.page.import.done'))
    },
  })
}

function handleEdit() {
  configFile.editConfig()
  operationsStore.add('settings', window.t('operations.settingsEdit'), '')
}

async function handleExport() {
  await configFile.exportConfig()
  operationsStore.add('settings', window.t('operations.settingsExport'), '')
  ElMessage.success(window.t('preferences.page.export.done'))
}

const handleSave = debounce(_handleSave, 500)

watch(() => JSON.stringify(preferenceData.value), () => {
  saveState.value = 'saving'
  handleSave()
})

watch(() => preferenceData.value.theme, (val) => {
  themeStore.update(val)
})

function _handleSave() {
  preferenceStore.setData(preferenceData.value)
  saveState.value = 'saved'

  if (saveTimer) {
    clearTimeout(saveTimer)
  }

  saveTimer = setTimeout(() => {
    saveState.value = 'saved'
  }, 2000)
}

onBeforeUnmount(() => {
  handleSave.cancel()

  if (saveTimer) {
    clearTimeout(saveTimer)
  }
})
</script>

<style scoped lang="postcss">
.settings-nav {
  gap: 4px;
  padding-bottom: 16px;
}

.settings-nav__title {
  padding: 6px 11px 8px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--app-muted);
}

.settings-nav-item__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.settings-nav-item__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 9.5px;
  font-weight: 700;
  color: var(--app-primary);
  background: var(--app-primary-soft);
}

.settings-nav__divider {
  height: 1px;
  margin: 8px 10px;
  background: var(--app-border);
}

.settings-preference-form {
  height: auto;
}

.settings-preference-form :deep(.overflow-auto) {
  overflow: visible;
}

.settings-preference-form :deep(.el-collapse-item__header) {
  height: auto;
  min-height: 54px;
  line-height: 1.4;
}

.settings-data-card {
  margin-top: 2px;
}
</style>
