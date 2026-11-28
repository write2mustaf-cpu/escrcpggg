<template>
  <div class="app-shell" :dir="isRtl ? 'rtl' : 'ltr'">
    <div
      v-if="isMobile && mobileOpen"
      class="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
      @click="mobileOpen = false"
    ></div>

    <aside
      class="app-sidebar app-region-drag"
      :class="{
        'is-collapsed': collapsed && !isMobile,
        'is-mobile-open': isMobile && mobileOpen,
      }"
    >
      <div class="app-brand" @dblclick="toggleCollapsed">
        <div class="app-brand-logo">
          <img src="$electron/resources/build/logo.png" alt="Escrcpy" />
        </div>
        <div class="app-brand-copy">
          <span class="app-brand-title">{{ appName }}</span>
          <span class="app-brand-subtitle">{{ $t('nav.brand.subtitle') }}</span>
        </div>
        <span class="app-nav-badge ml-auto">{{ version }}</span>
      </div>

      <nav class="app-nav *:app-region-no-drag">
        <div class="app-nav-section">
          {{ $t('nav.section.workspace') }}
        </div>

        <div
          v-for="item in navItems"
          :key="item.path"
          class="app-nav-item"
          :class="{ 'is-active': isActive(item) }"
          :title="collapsed && !isMobile ? $t(item.label) : ''"
          @click="go(item.path)"
        >
          <span class="app-nav-icon">
            <i :class="item.icon"></i>
          </span>
          <span class="app-nav-label">{{ $t(item.label) }}</span>
          <span v-if="item.badge" class="app-nav-badge">{{ item.badge }}</span>
        </div>

        <div class="app-nav-section">
          {{ $t('nav.section.quick') }}
        </div>

        <div class="app-nav-item" :title="$t('nav.action.logs')" @click="openQuickAction('log')">
          <span class="app-nav-icon"><i class="i-ph-scroll"></i></span>
          <span class="app-nav-label">{{ $t('nav.action.logs') }}</span>
        </div>

        <div class="app-nav-item" :title="$t('nav.action.terminal')" @click="openQuickAction('terminal')">
          <span class="app-nav-icon"><i class="i-ph-terminal-window"></i></span>
          <span class="app-nav-label">{{ $t('nav.action.terminal') }}</span>
        </div>
      </nav>

      <div class="app-sidebar-footer *:app-region-no-drag">
        <div v-if="!collapsed || isMobile" class="app-sidebar-footer-label">
          <span class="status-dot" :class="sessionsStore.count ? 'is-online' : ''"></span>
          {{ $t('nav.sessions.active', { count: sessionsStore.count }) }}
        </div>

        <div class="app-sidebar-actions">
          <button
            class="app-icon-button"
            :title="$t(isDark ? 'theme.toLight' : 'theme.toDark')"
            @click="toggleTheme"
          >
            <i :class="isDark ? 'i-ph-sun' : 'i-ph-moon-stars'"></i>
          </button>

          <el-dropdown trigger="click" @command="setLanguage">
            <button class="app-icon-button" :title="$t('nav.action.language')">
              <i class="i-ph-translate"></i>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="locale in localeOptions"
                  :key="locale.value"
                  :command="locale.value"
                >
                  <div class="flex items-center gap-2">
                    <span class="text-xs uppercase opacity-60">{{ locale.value }}</span>
                    <span>{{ locale.label }}</span>
                    <i v-if="locale.value === language" class="i-ph-check ml-auto text-primary-500"></i>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <button class="app-icon-button" :title="$t('nav.action.collapse')" @click="toggleCollapsed">
            <i :class="isRtl ? 'i-ph-caret-line-left' : 'i-ph-caret-line-right'"></i>
          </button>
        </div>

        <div v-if="!collapsed || isMobile" class="app-sidebar-footer-label">
          {{ $t('nav.brand.footer', { version }) }}
        </div>
      </div>
    </aside>

    <div class="app-content">
      <header class="app-topbar app-region-drag">
        <button
          v-if="isMobile"
          class="app-icon-button app-region-no-drag"
          :title="$t('nav.action.menu')"
          @click="mobileOpen = true"
        >
          <i class="i-ph-list"></i>
        </button>

        <div class="app-topbar-heading">
          <span class="app-topbar-title">{{ $t(pageMeta.title) }}</span>
          <span class="app-topbar-subtitle">{{ $t(pageMeta.subtitle) }}</span>
        </div>

        <div class="app-topbar-spacer"></div>

        <div class="app-topbar-actions">
          <button
            class="command-trigger app-region-no-drag"
            :title="$t('commandPalette.trigger')"
            :aria-label="$t('commandPalette.trigger')"
            @click="commandPalette?.open()"
          >
            <i class="i-ph-command"></i>
            <span class="command-trigger__label">{{ $t('commandPalette.trigger') }}</span>
            <kbd class="command-trigger__key">{{ $platform.is('macos') ? '⌘ K' : 'Ctrl K' }}</kbd>
          </button>

          <div
            class="badge-pill is-success cursor-pointer"
            :title="$t('nav.online.tips')"
            @click="go('/device')"
          >
            <span class="status-dot is-online"></span>
            {{ $t('nav.online.count', { count: deviceStore.onlineList.length }) }}
          </div>

          <div
            class="badge-pill cursor-pointer"
            :class="sessionsStore.count ? 'is-info' : ''"
            :title="$t('nav.sessions.tips')"
            @click="go('/dashboard')"
          >
            <i class="i-ph-monitor-play"></i>
            {{ sessionsStore.count }}
          </div>

          <div class="app-topbar-divider"></div>

          <QuickBar />

          <div class="app-topbar-divider"></div>

          <button
            class="app-icon-button"
            :title="$t(isDark ? 'theme.toLight' : 'theme.toDark')"
            @click="toggleTheme"
          >
            <i :class="isDark ? 'i-ph-sun' : 'i-ph-moon-stars'"></i>
          </button>

          <AppControls
            v-if="$platform.is('windows', 'linux')"
            v-bind="{ inline: true }"
          />
        </div>
      </header>

      <main class="app-main">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </RouterView>
      </main>
    </div>

    <CommandPalette ref="commandPalette" />
    <AppUpdateDialog />
  </div>
</template>

<script setup>
import { name as appName, version } from '/package.json'

import AppControls from '$/components/app-controls/index.vue'
import CommandPalette from '$/components/command-palette/index.vue'
import QuickBar from '$/components/quick-bar/index.vue'
import AppUpdateDialog from '$/hooks/use-app-update/dialog.vue'

const route = useRoute()
const router = useRouter()
const { language } = useI18n()

const deviceStore = useDeviceStore()
const preferenceStore = usePreferenceStore()
const themeStore = useThemeStore()
const sessionsStore = useSessionsStore()

const collapsed = useStorage('app-sidebar-collapsed', false)
const isMobile = useMediaQuery('(max-width: 900px)')
const mobileOpen = ref(false)
const commandPalette = ref(null)

const isDark = computed(() => themeStore.isDark)
const isRtl = computed(() => language.value === 'ar')

const localeOptions = [
  { label: 'العربية', value: 'ar' },
  { label: 'English', value: 'en-US' },
  { label: '简体中文', value: 'zh-CN' },
  { label: '繁體中文', value: 'zh-TW' },
  { label: '日本語', value: 'ja-JP' },
  { label: 'Русский', value: 'ru-RU' },
]

const navItems = computed(() => [
  {
    path: '/dashboard',
    label: 'nav.dashboard',
    icon: 'i-ph-squares-four',
    badge: '',
  },
  {
    path: '/device',
    label: 'nav.devices',
    icon: 'i-ph-device-mobile',
    badge: deviceStore.onlineList.length || '',
  },
  {
    path: '/preference',
    label: 'nav.settings',
    icon: 'i-ph-sliders-horizontal',
    badge: '',
  },
  {
    path: '/about',
    label: 'nav.about',
    icon: 'i-ph-info',
    badge: '',
  },
])

const pageMetaMap = {
  '/dashboard': {
    title: 'dashboard.title',
    subtitle: 'dashboard.subtitle',
  },
  '/device': {
    title: 'nav.devices',
    subtitle: 'device.page.subtitle',
  },
  '/preference': {
    title: 'nav.settings',
    subtitle: 'preferences.page.subtitle',
  },
  '/about': {
    title: 'nav.about',
    subtitle: 'about.page.subtitle',
  },
}

const pageMeta = computed(() => pageMetaMap[route.path] || {
  title: 'nav.dashboard',
  subtitle: 'nav.brand.subtitle',
})

watch(isMobile, (value) => {
  if (!value) {
    mobileOpen.value = false
  }
})

watch(() => route.path, () => {
  mobileOpen.value = false
})

watchEffect(() => {
  document.documentElement.dir = isRtl.value ? 'rtl' : 'ltr'
  document.documentElement.lang = language.value
})

function isActive(item) {
  return route.path === item.path
}

function go(path) {
  if (route.path !== path) {
    router.push(path)
  }
}

function toggleCollapsed() {
  if (isMobile.value) {
    mobileOpen.value = !mobileOpen.value
    return
  }

  collapsed.value = !collapsed.value
}

function toggleTheme() {
  const next = themeStore.isDark ? 'light' : 'dark'
  themeStore.update(next)
  preferenceStore.data.theme = next
  preferenceStore.setData(preferenceStore.data)
}

function setLanguage(value) {
  preferenceStore.data.language = value
  preferenceStore.setData(preferenceStore.data)
  window.$preload.store.set('common.language', value)
}

function openQuickAction(name) {
  document.querySelector(`[data-quick-action="${name}"]`)?.click()
}
</script>
