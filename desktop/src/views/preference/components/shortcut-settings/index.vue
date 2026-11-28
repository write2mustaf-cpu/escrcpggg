<template>
  <div class="surface-card surface-card--pad">
    <div class="section-heading">
      <div>
        <div class="section-title">
          <span class="section-icon"><i class="i-ph-keyboard"></i></span>
          {{ $t('shortcuts.title') }}
        </div>
        <div class="section-subtitle mt-1">
          {{ $t('shortcuts.subtitle') }}
        </div>
      </div>
      <div class="toolbar">
        <el-button size="small" plain :loading="shortcutsStore.registering" @click="resetAll">
          <template #icon>
            <i class="i-ph-arrow-counter-clockwise"></i>
          </template>
          {{ $t('shortcuts.resetAll') }}
        </el-button>
      </div>
    </div>

    <div class="shortcut-list">
      <div
        v-for="action in shortcutActions"
        :key="action.id"
        class="shortcut-row"
        :class="{ 'is-recording': recordingId === action.id }"
      >
        <span class="shortcut-row__icon"><i :class="action.icon"></i></span>

        <div class="shortcut-row__body">
          <div class="shortcut-row__label">
            {{ $t(action.label) }}
          </div>
          <div class="shortcut-row__hint">
            {{ $t(action.hint) }}
          </div>
          <div v-if="shortcutsStore.failures[action.id]" class="shortcut-row__error">
            <i class="i-ph-warning-circle"></i>
            {{ $t('shortcuts.error.conflict') }}
          </div>
        </div>

        <button
          class="shortcut-keys"
          :class="{ 'is-recording': recordingId === action.id }"
          @click="startRecording(action)"
        >
          <template v-if="recordingId === action.id">
            <span class="shortcut-recording-dot"></span>
            {{ recordingKeys ? displayAccelerator(recordingKeys) : $t('shortcuts.pressKeys') }}
          </template>
          <template v-else-if="shortcutsStore.config[action.id]">
            <template v-for="(key, index) in displayKeys(shortcutsStore.config[action.id])" :key="index">
              <span v-if="index" class="shortcut-plus">+</span>
              <kbd class="kbd">{{ key }}</kbd>
            </template>
          </template>
          <span v-else class="shortcut-empty">{{ $t('shortcuts.notSet') }}</span>
        </button>

        <div class="shortcut-row__actions">
          <el-tooltip :content="$t('shortcuts.reset')" placement="top">
            <el-button circle size="small" text @click="shortcutsStore.resetOne(action.id)">
              <i class="i-ph-arrow-counter-clockwise"></i>
            </el-button>
          </el-tooltip>
          <el-tooltip :content="$t('shortcuts.clear')" placement="top">
            <el-button circle size="small" text @click="shortcutsStore.clearOne(action.id)">
              <i class="i-ph-x"></i>
            </el-button>
          </el-tooltip>
        </div>
      </div>
    </div>

    <div class="shortcut-tip">
      <i class="i-ph-info"></i>
      <span>{{ $t('shortcuts.tip') }}</span>
    </div>
  </div>
</template>

<script setup>
import { shortcutActions } from '$/store/shortcuts/index.js'

const shortcutsStore = useShortcutsStore()
const operationsStore = useOperationsStore()

const recordingId = ref('')
const recordingKeys = ref('')

function isMac() {
  return navigator.platform.toLowerCase().includes('mac')
}

function displayKeys(accelerator = '') {
  return accelerator
    .split('+')
    .filter(Boolean)
    .map((key) => {
      if (key === 'CommandOrControl') {
        return isMac() ? '⌘' : 'Ctrl'
      }

      if (key === 'Alt') {
        return isMac() ? '⌥' : 'Alt'
      }

      if (key === 'Shift') {
        return isMac() ? '⇧' : 'Shift'
      }

      if (key === 'Super') {
        return isMac() ? '⌘' : 'Win'
      }

      return key
    })
}

function displayAccelerator(accelerator) {
  return displayKeys(accelerator).join(' + ')
}

function normalizeKey(event) {
  const code = event.code || ''

  if (/^Key[A-Z]$/.test(code)) {
    return code.slice(3)
  }

  if (/^Digit\d$/.test(code)) {
    return code.slice(5)
  }

  if (/^F\d{1,2}$/.test(code)) {
    return code
  }

  const map = {
    Space: 'Space',
    Enter: 'Enter',
    NumpadEnter: 'Enter',
    Escape: 'Escape',
    Backspace: 'Backspace',
    Delete: 'Delete',
    Tab: 'Tab',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    Home: 'Home',
    End: 'End',
    PageUp: 'PageUp',
    PageDown: 'PageDown',
    Insert: 'Insert',
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Semicolon: ';',
    Quote: '\'',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backquote: '`',
  }

  return map[code] || ''
}

function buildAccelerator(event) {
  const keys = []
  const key = normalizeKey(event)

  if (event.ctrlKey || event.metaKey) {
    keys.push('CommandOrControl')
  }

  if (event.altKey) {
    keys.push('Alt')
  }

  if (event.shiftKey) {
    keys.push('Shift')
  }

  if (!key) {
    return {
      accelerator: keys.join('+'),
      complete: false,
    }
  }

  keys.push(key)

  return {
    accelerator: keys.join('+'),
    complete: keys.length > 1 || /^F\d{1,2}$/.test(key),
  }
}

function onKeyDown(event) {
  if (!recordingId.value) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  if (event.key === 'Escape') {
    stopRecording()
    return
  }

  if (['Backspace', 'Delete'].includes(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
    shortcutsStore.clearOne(recordingId.value)
    stopRecording()
    return
  }

  const result = buildAccelerator(event)

  recordingKeys.value = result.accelerator

  if (!result.complete) {
    return
  }

  const duplicate = shortcutActions.find((action) => {
    return action.id !== recordingId.value && shortcutsStore.config[action.id] === result.accelerator
  })

  if (duplicate) {
    ElMessage.warning(window.t('shortcuts.error.duplicate', { name: window.t(duplicate.label) }))
    return
  }

  const currentId = recordingId.value

  shortcutsStore.setAccelerator(currentId, result.accelerator).then((success) => {
    if (success) {
      ElMessage.success(window.t('shortcuts.saved'))
      operationsStore.add('settings', window.t('operations.shortcutSaved'), result.accelerator)
    }
  })

  stopRecording()
}

async function startRecording(action) {
  if (recordingId.value === action.id) {
    stopRecording()
    return
  }

  recordingId.value = action.id
  recordingKeys.value = ''

  await nextTick()
  window.addEventListener('keydown', onKeyDown, true)
}

function stopRecording() {
  recordingId.value = ''
  recordingKeys.value = ''
  window.removeEventListener('keydown', onKeyDown, true)
}

async function resetAll() {
  await shortcutsStore.resetAll()
  ElMessage.success(window.t('shortcuts.reset.done'))
}

onBeforeUnmount(() => {
  stopRecording()
})
</script>

<style scoped>
.shortcut-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.shortcut-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid transparent;
  transition: all 0.22s ease;
}

.shortcut-row:hover {
  background: var(--app-surface-muted);
  border-color: var(--app-border);
}

.shortcut-row.is-recording {
  background: var(--app-primary-soft);
  border-color: color-mix(in srgb, var(--app-primary) 32%, transparent);
}

.shortcut-row__icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  font-size: 18px;
  color: var(--app-primary);
  background: var(--app-primary-soft);
}

.shortcut-row__body {
  flex: 1;
  min-width: 0;
}

.shortcut-row__label {
  font-size: 13px;
  font-weight: 650;
}

.shortcut-row__hint {
  margin-top: 2px;
  font-size: 11px;
  line-height: 1.4;
  color: var(--app-muted);
}

.shortcut-row__error {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 4px;
  font-size: 10.5px;
  color: var(--app-danger);
}

.shortcut-keys {
  flex: none;
  min-width: 160px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 3px;
  height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px dashed var(--app-border-strong);
  background: var(--app-surface-solid);
  color: var(--app-text);
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.shortcut-keys:hover {
  border-color: var(--app-primary);
  background: var(--app-primary-soft);
}

.shortcut-keys.is-recording {
  border-style: solid;
  border-color: var(--app-primary);
  background: var(--app-primary-soft);
  animation: recordingPulse 1.4s ease-in-out infinite;
}

.shortcut-plus {
  color: var(--app-muted);
  font-size: 10px;
}

.shortcut-empty {
  color: var(--app-muted);
  font-size: 11px;
}

.shortcut-recording-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--app-danger);
  margin-inline-end: 6px;
  animation: recordingPulse 1s ease-in-out infinite;
}

.shortcut-row__actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 0.5;
  transition: opacity 0.2s ease;
}

.shortcut-row:hover .shortcut-row__actions {
  opacity: 1;
}

.shortcut-tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  padding: 11px 14px;
  border-radius: 12px;
  font-size: 11px;
  line-height: 1.55;
  color: var(--app-muted);
  background: var(--app-surface-muted);
  border: 1px solid var(--app-border);
}

.kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 6px;
  border: 1px solid var(--app-border-strong);
  border-bottom-width: 2px;
  background: var(--app-surface-muted);
  font-family: 'Cascadia Code', ui-monospace, monospace;
  font-size: 10.5px;
  font-weight: 600;
  color: var(--app-text-soft);
}

@keyframes recordingPulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--app-primary) 18%, transparent);
  }
  50% {
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--app-primary) 0%, transparent);
  }
}

@media (max-width: 720px) {
  .shortcut-row {
    flex-wrap: wrap;
  }

  .shortcut-keys {
    width: 100%;
    order: 3;
  }

  .shortcut-row__actions {
    margin-inline-start: auto;
  }
}
</style>
