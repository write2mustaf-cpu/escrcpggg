<template>
  <Teleport to="body">
    <Transition name="cmdk">
      <div
        v-if="visible"
        class="cmdk-layer"
        @mousedown.self="close"
      >
        <div
          class="cmdk"
          role="dialog"
          aria-modal="true"
          :aria-label="t('commandPalette.title')"
        >
          <div class="cmdk-search">
            <i class="i-ph-magnifying-glass"></i>

            <input
              ref="inputRef"
              v-model="query"
              class="cmdk-input"
              type="text"
              :placeholder="t('commandPalette.placeholder')"
              :aria-label="t('commandPalette.placeholder')"
              autocomplete="off"
              spellcheck="false"
              @keydown="onKeydown"
            />

            <kbd class="cmdk-kbd">ESC</kbd>
          </div>

          <div class="cmdk-body">
            <template v-if="groups.length">
              <section
                v-for="group in groups"
                :key="group.key"
                class="cmdk-group"
              >
                <div class="cmdk-group__label">
                  {{ t(group.label) }}
                </div>

                <button
                  v-for="item in group.items"
                  :key="item.id"
                  class="cmdk-item"
                  :class="{ 'is-active': item.index === selectedIndex }"
                  type="button"
                  @mousemove="selectedIndex = item.index"
                  @click="run(item)"
                >
                  <span class="cmdk-item__icon">
                    <i :class="item.icon"></i>
                  </span>

                  <span class="cmdk-item__copy">
                    <span class="cmdk-item__title">{{ item.title }}</span>
                    <span v-if="item.hint" class="cmdk-item__hint">{{ item.hint }}</span>
                  </span>

                  <span v-if="item.badge" class="cmdk-item__badge">{{ item.badge }}</span>
                  <i class="i-ph-arrow-elbow-down-left cmdk-item__enter"></i>
                </button>
              </section>
            </template>

            <div v-else class="cmdk-empty">
              <span class="cmdk-empty__icon"><i class="i-ph-magnifying-glass"></i></span>
              <strong>{{ t('commandPalette.empty') }}</strong>
              <span>{{ t('commandPalette.emptyHint') }}</span>
            </div>
          </div>

          <footer class="cmdk-footer">
            <span class="cmdk-footer__hint"><kbd class="cmdk-kbd">↑</kbd><kbd class="cmdk-kbd">↓</kbd> {{ t('commandPalette.navigate') }}</span>
            <span class="cmdk-footer__hint"><kbd class="cmdk-kbd">↵</kbd> {{ t('commandPalette.select') }}</span>
            <span class="cmdk-footer__brand">
              <i class="i-ph-lightning"></i>
              {{ t('commandPalette.brand') }}
            </span>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const deviceStore = useDeviceStore()
const preferenceStore = usePreferenceStore()
const sessionsStore = useSessionsStore()
const systemStore = useSystemStore()
const themeStore = useThemeStore()
const operationsStore = useOperationsStore()
const mirrorAction = useMirrorAction()

const visible = ref(false)
const query = ref('')
const selectedIndex = ref(0)
const inputRef = ref(null)

const onlineDevices = computed(() => deviceStore.onlineList || [])
const allDevices = computed(() => deviceStore.list || [])

function go(path) {
  if (route.fullPath !== path) {
    router.push(path)
  }
}

function clickQuickAction(name) {
  window.setTimeout(() => {
    document.querySelector(`[data-quick-action="${name}"]`)?.click()
  }, 60)
}

async function refreshData() {
  await deviceStore.getList({ force: true })
  await Promise.all([
    sessionsStore.refresh({ force: true }),
    systemStore.refresh({ force: true }),
  ])
  ElMessage.success(t('commandPalette.refresh.success'))
}

async function mirrorAll() {
  if (!onlineDevices.value.length) {
    ElMessage.warning(t('commandPalette.mirrorAll.empty'))
    return false
  }

  operationsStore.add(
    'mirror',
    t('operations.mirrorAll', { count: onlineDevices.value.length }),
    `${onlineDevices.value.length}`,
  )

  await mirrorAction.invoke(onlineDevices.value.map(item => item.id))
}

async function stopAll() {
  if (!sessionsStore.count) {
    ElMessage.warning(t('commandPalette.stopAll.empty'))
    return false
  }

  await sessionsStore.stopAll()
  operationsStore.add('session', t('commandPalette.stopAll'), '')
  ElMessage.success(t('commandPalette.stopAll.success'))
}

function toggleTheme() {
  const next = themeStore.isDark ? 'light' : 'dark'
  themeStore.update(next)
  preferenceStore.data.theme = next
  preferenceStore.setData(preferenceStore.data)
  ElMessage.success(t(next === 'dark' ? 'theme.dark.enabled' : 'theme.light.enabled'))
}

function openPairing() {
  if (route.path === '/device') {
    window.dispatchEvent(new CustomEvent('escrcpy:open-pairing'))
    return
  }

  router.push({ path: '/device', query: { action: 'pair' } })
}

function openTerminal() {
  if (!onlineDevices.value.length) {
    ElMessage.warning(t('commandPalette.terminal.empty'))
    return false
  }

  clickQuickAction('terminal')
}

async function mirrorDevice(device) {
  operationsStore.add(
    'mirror',
    t('operations.mirror', { name: deviceStore.getDisplayName(device) }),
    device.id,
  )
  await mirrorAction.invoke(device.id)
}

async function reconnectDevice(device) {
  const ok = await deviceStore.reconnect(device.id, { silent: false })
  if (ok) {
    ElMessage.success(t('commandPalette.device.reconnected', { name: deviceStore.getDisplayName(device) }))
  }
}

async function copySerial(device) {
  try {
    await navigator.clipboard.writeText(device.id)
    ElMessage.success(t('commandPalette.device.copied'))
  }
  catch {
    ElMessage.warning(t('commandPalette.device.copyFailed'))
  }
}

const pageActions = computed(() => [
  {
    id: 'page-dashboard',
    group: 'pages',
    icon: 'i-ph-squares-four',
    title: t('commandPalette.dashboard'),
    hint: t('commandPalette.dashboard.hint'),
    keywords: 'dashboard home overview',
    run: () => go('/dashboard'),
  },
  {
    id: 'page-devices',
    group: 'pages',
    icon: 'i-ph-device-mobile',
    title: t('commandPalette.devices'),
    hint: t('commandPalette.devices.hint'),
    keywords: 'devices phones usb wifi',
    run: () => go('/device'),
  },
  {
    id: 'page-settings',
    group: 'pages',
    icon: 'i-ph-sliders-horizontal',
    title: t('commandPalette.settings'),
    hint: t('commandPalette.settings.hint'),
    keywords: 'settings preferences options',
    run: () => go('/preference'),
  },
  {
    id: 'page-about',
    group: 'pages',
    icon: 'i-ph-info',
    title: t('commandPalette.about'),
    hint: t('commandPalette.about.hint'),
    keywords: 'about version update support donate',
    run: () => go('/about'),
  },
])

const quickActions = computed(() => [
  {
    id: 'action-refresh',
    group: 'actions',
    icon: 'i-ph-arrows-clockwise',
    title: t('commandPalette.refresh'),
    hint: t('commandPalette.refresh.hint'),
    keywords: 'refresh reload scan adb',
    run: refreshData,
  },
  {
    id: 'action-mirror-all',
    group: 'actions',
    icon: 'i-ph-monitor-play',
    title: t('commandPalette.mirrorAll'),
    hint: t('commandPalette.mirrorAll.hint'),
    keywords: 'mirror display all screens scrcpy',
    run: mirrorAll,
  },
  {
    id: 'action-stop-all',
    group: 'actions',
    icon: 'i-ph-stop-circle',
    title: t('commandPalette.stopAll'),
    hint: t('commandPalette.stopAll.hint'),
    keywords: 'stop close sessions',
    run: stopAll,
  },
  {
    id: 'action-pair',
    group: 'actions',
    icon: 'i-ph-wifi-high',
    title: t('commandPalette.pair'),
    hint: t('commandPalette.pair.hint'),
    keywords: 'wireless pair wifi qr code',
    run: openPairing,
  },
  {
    id: 'action-theme',
    group: 'actions',
    icon: themeStore.isDark ? 'i-ph-sun' : 'i-ph-moon-stars',
    title: t('commandPalette.theme'),
    hint: t('commandPalette.theme.hint'),
    keywords: 'theme dark light appearance',
    run: toggleTheme,
  },
  {
    id: 'action-logs',
    group: 'actions',
    icon: 'i-ph-scroll',
    title: t('commandPalette.logs'),
    hint: t('commandPalette.logs.hint'),
    keywords: 'logs history operations errors',
    run: () => clickQuickAction('log'),
  },
  {
    id: 'action-terminal',
    group: 'actions',
    icon: 'i-ph-terminal-window',
    title: t('commandPalette.terminal'),
    hint: t('commandPalette.terminal.hint'),
    keywords: 'terminal shell adb command',
    run: openTerminal,
  },
])

const deviceActions = computed(() => {
  return allDevices.value.flatMap((device) => {
    const name = deviceStore.getDisplayName(device)
    const online = deviceStore.isOnline(device)
    const items = [
      {
        id: `device-manage-${device.id}`,
        group: 'devices',
        icon: online ? 'i-ph-device-mobile' : 'i-ph-plug',
        title: online ? t('commandPalette.device.mirror', { name }) : t('commandPalette.device.manage', { name }),
        hint: online ? t('commandPalette.device.mirror.hint') : t('commandPalette.device.manage.hint'),
        keywords: `${device.id} ${name} ${device.name || ''} ${device.model || ''}`,
        badge: device.status,
        run: () => (online ? mirrorDevice(device) : go('/device')),
      },
      {
        id: `device-copy-${device.id}`,
        group: 'devices',
        icon: 'i-ph-copy',
        title: t('commandPalette.device.copy', { name }),
        hint: t('commandPalette.device.copy.hint'),
        keywords: `${device.id} copy serial clipboard`,
        run: () => copySerial(device),
      },
    ]

    if (!online && device.wifi) {
      items.splice(1, 0, {
        id: `device-reconnect-${device.id}`,
        group: 'devices',
        icon: 'i-ph-plugs-connected',
        title: t('commandPalette.device.reconnect', { name }),
        hint: t('commandPalette.device.reconnect.hint'),
        keywords: `${device.id} reconnect wireless retry`,
        run: () => reconnectDevice(device),
      })
    }

    return items
  })
})

const filteredItems = computed(() => {
  const keyword = query.value.trim().toLowerCase()

  if (!keyword) {
    return [...pageActions.value, ...deviceActions.value.slice(0, 6), ...quickActions.value]
  }

  return [...pageActions.value, ...deviceActions.value, ...quickActions.value]
    .filter(item => [item.title, item.hint, item.keywords]
      .filter(Boolean)
      .some(value => String(value).toLowerCase().includes(keyword)))
    .slice(0, 18)
})

const groups = computed(() => {
  const labels = {
    pages: 'commandPalette.group.pages',
    devices: 'commandPalette.group.devices',
    actions: 'commandPalette.group.actions',
  }

  return Object.entries(labels)
    .map(([key, label]) => {
      const items = filteredItems.value
        .filter(item => item.group === key)
        .map(item => ({
          ...item,
          index: filteredItems.value.findIndex(entry => entry.id === item.id),
        }))

      return { key, label, items }
    })
    .filter(group => group.items.length)
})

const flatItems = computed(() => groups.value.flatMap(group => group.items))

watch(query, () => {
  selectedIndex.value = 0
})

watch(visible, async (value) => {
  document.documentElement.style.overflow = value ? 'hidden' : ''

  if (!value) {
    query.value = ''
    return
  }

  selectedIndex.value = 0
  deviceStore.getList().catch(() => {})

  await nextTick()
  inputRef.value?.focus()
})

onBeforeUnmount(() => {
  document.documentElement.style.overflow = ''
})

function ensureSelectionVisible() {
  nextTick(() => {
    document.querySelector('.cmdk-item.is-active')?.scrollIntoView({ block: 'nearest' })
  })
}

function moveSelection(step) {
  if (!flatItems.value.length) {
    return
  }

  const total = flatItems.value.length
  selectedIndex.value = (selectedIndex.value + step + total) % total
  ensureSelectionVisible()
}

function onKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    moveSelection(1)
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    moveSelection(-1)
    return
  }

  if (event.key === 'Enter') {
    event.preventDefault()
    const item = flatItems.value[selectedIndex.value]
    if (item) {
      run(item)
    }
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

async function run(item) {
  close()
  await nextTick()

  try {
    await item.run()
  }
  catch (error) {
    console.warn('commandPalette.run.error', error?.message || error)
    ElMessage.error(t('commandPalette.failed'))
  }
}

function open() {
  visible.value = true
}

function close() {
  visible.value = false
}

function onGlobalKeydown(event) {
  if (event.target?.closest?.('.xterm')) {
    return
  }

  if (event.key === 'Escape' && visible.value) {
    event.preventDefault()
    close()
    return
  }

  const modifier = event.ctrlKey || event.metaKey

  if (modifier && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    visible.value ? close() : open()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
})

defineExpose({ open, close })
</script>

<style lang="postcss" scoped>
.cmdk-layer {
  position: fixed;
  inset: 0;
  z-index: 2200;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: max(9vh, 56px) 20px 24px;
  background: radial-gradient(circle at 50% 0%, rgba(22, 184, 163, 0.14), transparent 42%), rgba(6, 12, 20, 0.44);
  backdrop-filter: blur(10px);
}

.cmdk {
  width: min(720px, 100%);
  max-height: min(72vh, 620px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--app-text);
  background: color-mix(in srgb, var(--app-surface-solid) 94%, transparent);
  border: 1px solid var(--app-border-strong);
  border-radius: var(--app-radius-lg);
  box-shadow:
    var(--app-shadow-lg),
    0 0 0 1px rgba(255, 255, 255, 0.04) inset;
}

.cmdk-search {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--app-border);
  background: linear-gradient(180deg, rgba(15, 140, 121, 0.06), transparent);
}

.cmdk-search > i {
  font-size: 20px;
  color: var(--app-primary);
}

.cmdk-input {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0;
  color: var(--app-text);
  font-size: 17px;
  font-weight: 500;
  background: transparent;
  border: 0;
  outline: 0;
}

.cmdk-input::placeholder {
  color: var(--app-muted);
  font-weight: 400;
}

.cmdk-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 10px 10px;
  scrollbar-width: thin;
}

.cmdk-group {
  padding: 6px 0 2px;
}

.cmdk-group__label {
  padding: 8px 10px 6px;
  color: var(--app-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.cmdk-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  color: var(--app-text);
  text-align: start;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--app-radius-sm);
  cursor: pointer;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ease;
}

.cmdk-item:hover {
  background: color-mix(in srgb, var(--app-primary) 6%, transparent);
  border-color: color-mix(in srgb, var(--app-primary) 16%, transparent);
}

.cmdk-item.is-active {
  background: var(--app-primary-soft);
  border-color: color-mix(in srgb, var(--app-primary) 32%, transparent);
  transform: translateX(2px);
}

.cmdk-item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: none;
  color: var(--app-primary);
  background: color-mix(in srgb, var(--app-primary) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--app-primary) 18%, transparent);
  border-radius: 10px;
}

.cmdk-item__icon i {
  font-size: 17px;
}

.cmdk-item__copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.cmdk-item__title {
  overflow: hidden;
  font-size: 13px;
  font-weight: 650;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cmdk-item__hint {
  overflow: hidden;
  color: var(--app-muted);
  font-size: 11px;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cmdk-item__badge {
  flex: none;
  padding: 3px 8px;
  color: var(--app-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: var(--app-surface-muted);
  border: 1px solid var(--app-border);
  border-radius: 999px;
}

.cmdk-item__enter {
  flex: none;
  color: var(--app-muted);
  font-size: 14px;
  opacity: 0;
  transition: opacity 0.16s ease;
}

.cmdk-item.is-active .cmdk-item__enter {
  opacity: 1;
}

.cmdk-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 42px 20px;
  color: var(--app-muted);
  text-align: center;
  font-size: 12px;
}

.cmdk-empty__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 4px;
  color: var(--app-primary);
  background: var(--app-primary-soft);
  border-radius: 16px;
}

.cmdk-empty__icon i {
  font-size: 22px;
}

.cmdk-empty strong {
  color: var(--app-text);
  font-size: 14px;
}

.cmdk-footer {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  color: var(--app-muted);
  font-size: 10px;
  border-top: 1px solid var(--app-border);
  background: var(--app-surface-muted);
}

.cmdk-footer__hint {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.cmdk-footer__brand {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: auto;
  color: var(--app-primary);
  font-weight: 700;
}

.cmdk-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  color: var(--app-text-soft);
  font-family: inherit;
  font-size: 9px;
  font-weight: 700;
  background: var(--app-surface-solid);
  border: 1px solid var(--app-border-strong);
  border-radius: 6px;
  box-shadow: 0 1px 0 var(--app-border-strong);
}

.cmdk-enter-active,
.cmdk-leave-active {
  transition: opacity 0.18s ease;
}

.cmdk-enter-active .cmdk,
.cmdk-leave-active .cmdk {
  transition:
    transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 0.18s ease;
}

.cmdk-enter-from,
.cmdk-leave-to {
  opacity: 0;
}

.cmdk-enter-from .cmdk,
.cmdk-leave-to .cmdk {
  opacity: 0;
  transform: translateY(-10px) scale(0.985);
}

@media (max-width: 640px) {
  .cmdk-layer {
    padding: 12px;
  }

  .cmdk {
    max-height: calc(100vh - 24px);
    border-radius: var(--app-radius);
  }

  .cmdk-footer__brand {
    display: none;
  }
}
</style>
