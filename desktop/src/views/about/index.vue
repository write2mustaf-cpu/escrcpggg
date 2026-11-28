<template>
  <div class="page-scroll">
    <div class="page-container">
      <section class="about-hero animate-in">
        <div class="about-logo">
          <img src="$electron/resources/build/logo.png" alt="Escrcpy" />
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-3 flex-wrap">
            <h1 class="about-title">
              {{ appName }}
            </h1>
            <span class="version-chip"><i class="i-ph-seal-check"></i> v{{ version }}</span>
          </div>
          <p class="about-tagline">
            {{ $t('about.description') }}
          </p>
          <div class="about-pills">
            <span class="badge-pill is-success"><i class="i-ph-device-mobile"></i> {{ $t('about.pill.android') }}</span>
            <span class="badge-pill is-info"><i class="i-ph-monitor"></i> {{ $t('about.pill.windows') }}</span>
            <span class="badge-pill"><i class="i-ph-wifi-high"></i> {{ $t('about.pill.wireless') }}</span>
          </div>
        </div>

        <div class="about-hero__actions">
          <el-button type="primary" :loading="updateState.checking || updateState.downloading" @click="handleUpdate">
            <template #icon>
              <i class="i-ph-cloud-arrow-down"></i>
            </template>
            {{ updateButtonText }}
          </el-button>
          <el-button plain @click="openTelegram">
            <template #icon>
              <i class="i-ph-telegram-logo"></i>
            </template>
            {{ $t('about.updateChannel') }}
          </el-button>
        </div>
      </section>

      <section class="stat-grid stagger-children">
        <article class="stat-card" style="--stat-color: #0f8c79">
          <span class="stat-icon"><i class="i-ph-tag"></i></span>
          <div>
            <div class="stat-value !text-xl">
              {{ version }}
            </div>
            <div class="stat-label">
              {{ $t('about.info.version') }}
            </div>
          </div>
        </article>

        <article class="stat-card" style="--stat-color: #0ea5e9">
          <span class="stat-icon"><i class="i-ph-monitor"></i></span>
          <div>
            <div class="stat-value !text-xl">
              {{ platformLabel }}
            </div>
            <div class="stat-label">
              {{ $t('about.info.platform') }}
            </div>
          </div>
        </article>

        <article class="stat-card" style="--stat-color: #d9a441">
          <span class="stat-icon"><i class="i-ph-scales"></i></span>
          <div>
            <div class="stat-value !text-xl">
              Apache 2.0
            </div>
            <div class="stat-label">
              {{ $t('about.info.license') }}
            </div>
          </div>
        </article>

        <article class="stat-card" style="--stat-color: #8b5cf6">
          <span class="stat-icon"><i class="i-ph-cpu"></i></span>
          <div>
            <div class="stat-value !text-xl">
              Electron
            </div>
            <div class="stat-label">
              {{ versions?.electron ? `v${versions.electron}` : $t('about.info.runtime') }}
            </div>
          </div>
        </article>
      </section>

      <section class="dashboard-split">
        <div class="flex flex-col gap-4">
          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div>
                <div class="section-title">
                  <span class="section-icon"><i class="i-ph-info"></i></span>
                  {{ $t('about.details.title') }}
                </div>
                <div class="section-subtitle mt-1">
                  {{ $t('about.details.subtitle') }}
                </div>
              </div>
            </div>

            <div class="info-list">
              <div class="info-row">
                <span class="info-row__icon"><i class="i-ph-buildings"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.details.developer') }}
                  </div>
                  <div class="info-row__value">
                    {{ $t('about.details.developer.value') }}
                  </div>
                </div>
              </div>

              <div class="info-row">
                <span class="info-row__icon"><i class="i-ph-copyright"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.details.copyright') }}
                  </div>
                  <div class="info-row__value">
                    {{ copyright }}
                  </div>
                </div>
              </div>

              <div class="info-row cursor-pointer" @click="openTelegram">
                <span class="info-row__icon"><i class="i-ph-telegram-logo"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.details.channel') }}
                  </div>
                  <div class="info-row__value is-link">
                    {{ telegramUrl }}
                  </div>
                </div>
                <i class="i-ph-arrow-up-right muted"></i>
              </div>

              <div class="info-row cursor-pointer" @click="openEmail">
                <span class="info-row__icon"><i class="i-ph-envelope-simple"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.details.email') }}
                  </div>
                  <div class="info-row__value is-link">
                    {{ supportEmail }}
                  </div>
                </div>
                <i class="i-ph-arrow-up-right muted"></i>
              </div>

              <div class="info-row cursor-pointer" @click="openDocs">
                <span class="info-row__icon"><i class="i-ph-book-open"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.details.docs') }}
                  </div>
                  <div class="info-row__value is-link">
                    {{ $t('about.details.docs.value') }}
                  </div>
                </div>
                <i class="i-ph-arrow-up-right muted"></i>
              </div>
            </div>

            <div class="about-update-status">
              <span class="status-dot" :class="updateState.updateAvailable ? 'is-unauthorized' : 'is-online'"></span>
              {{ updateStatusText }}
            </div>
          </div>

          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div>
                <div class="section-title">
                  <span class="section-icon"><i class="i-ph-sparkle"></i></span>
                  {{ $t('about.features.title') }}
                </div>
                <div class="section-subtitle mt-1">
                  {{ $t('about.features.subtitle') }}
                </div>
              </div>
            </div>

            <div class="feature-grid">
              <div class="feature-item">
                <span class="feature-item__icon"><i class="i-ph-devices"></i></span>
                <div>
                  <div class="feature-item__title">
                    {{ $t('about.features.multi.title') }}
                  </div>
                  <div class="feature-item__desc">
                    {{ $t('about.features.multi.desc') }}
                  </div>
                </div>
              </div>
              <div class="feature-item">
                <span class="feature-item__icon"><i class="i-ph-monitor-play"></i></span>
                <div>
                  <div class="feature-item__title">
                    {{ $t('about.features.mirror.title') }}
                  </div>
                  <div class="feature-item__desc">
                    {{ $t('about.features.mirror.desc') }}
                  </div>
                </div>
              </div>
              <div class="feature-item">
                <span class="feature-item__icon"><i class="i-ph-wifi-high"></i></span>
                <div>
                  <div class="feature-item__title">
                    {{ $t('about.features.wireless.title') }}
                  </div>
                  <div class="feature-item__desc">
                    {{ $t('about.features.wireless.desc') }}
                  </div>
                </div>
              </div>
              <div class="feature-item">
                <span class="feature-item__icon"><i class="i-ph-folder-simple"></i></span>
                <div>
                  <div class="feature-item__title">
                    {{ $t('about.features.files.title') }}
                  </div>
                  <div class="feature-item__desc">
                    {{ $t('about.features.files.desc') }}
                  </div>
                </div>
              </div>
              <div class="feature-item">
                <span class="feature-item__icon"><i class="i-ph-record"></i></span>
                <div>
                  <div class="feature-item__title">
                    {{ $t('about.features.record.title') }}
                  </div>
                  <div class="feature-item__desc">
                    {{ $t('about.features.record.desc') }}
                  </div>
                </div>
              </div>
              <div class="feature-item">
                <span class="feature-item__icon"><i class="i-ph-clipboard-text"></i></span>
                <div>
                  <div class="feature-item__title">
                    {{ $t('about.features.clipboard.title') }}
                  </div>
                  <div class="feature-item__desc">
                    {{ $t('about.features.clipboard.desc') }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          <section class="donation-card">
            <span class="donation-eyebrow"><i class="i-ph-heart-straight"></i> {{ $t('about.support.eyebrow') }}</span>
            <h2 class="donation-title">
              {{ $t('about.support.title') }}
            </h2>
            <p class="donation-message">
              {{ $t('about.support.message') }}
            </p>

            <div class="donation-wallet">
              <div class="min-w-0 flex-1">
                <div class="donation-wallet__label">
                  {{ $t('about.support.method') }}
                </div>
                <div class="donation-wallet__method">
                  شام كاش – Sham Cash
                </div>
                <div class="donation-wallet__label mt-3">
                  {{ $t('about.support.transferId') }}
                </div>
                <div class="donation-wallet__value mono" dir="ltr">
                  {{ shamCashId }}
                </div>
              </div>
              <button
                class="copy-button"
                :class="{ 'is-copied': copied }"
                :title="$t('about.support.copy')"
                :aria-label="$t('about.support.copy')"
                @click="copyShamCashId"
              >
                <i :class="copied ? 'i-ph-check-circle' : 'i-ph-copy'"></i>
                {{ copied ? $t('about.support.copied') : $t('about.support.copyShort') }}
              </button>
            </div>

            <div class="donation-contact">
              <div class="info-row !p-0" @click="openTelegram">
                <span class="info-row__icon !h-9 !w-9 !text-base"><i class="i-ph-telegram-logo"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.support.channel') }}
                  </div>
                  <div class="info-row__value !text-white/90">
                    @SourceForging
                  </div>
                </div>
                <i class="i-ph-arrow-up-right text-white/50"></i>
              </div>

              <div class="info-row !p-0" @click="openEmail">
                <span class="info-row__icon !h-9 !w-9 !text-base"><i class="i-ph-envelope-simple"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.support.email') }}
                  </div>
                  <div class="info-row__value !text-white/90">
                    {{ supportEmail }}
                  </div>
                </div>
                <i class="i-ph-arrow-up-right text-white/50"></i>
              </div>

              <div class="info-row !p-0">
                <span class="info-row__icon !h-9 !w-9 !text-base"><i class="i-ph-user-circle"></i></span>
                <div class="info-row__body">
                  <div class="info-row__label">
                    {{ $t('about.support.manager') }}
                  </div>
                  <div class="info-row__value !text-white/90">
                    {{ $t('about.support.manager.value') }}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div class="surface-card surface-card--pad">
            <div class="section-heading">
              <div class="section-title">
                <span class="section-icon"><i class="i-ph-desktop"></i></span>
                {{ $t('about.system.title') }}
              </div>
              <span class="badge-pill">{{ platformLabel }}</span>
            </div>

            <div class="system-facts !mt-0">
              <div class="system-fact">
                <span>{{ $t('about.system.app') }}</span>
                <strong>v{{ version }}</strong>
              </div>
              <div class="system-fact">
                <span>Electron</span>
                <strong>{{ versions?.electron || '—' }}</strong>
              </div>
              <div class="system-fact">
                <span>Chromium</span>
                <strong>{{ versions?.chrome?.split('.')[0] || '—' }}</strong>
              </div>
              <div class="system-fact">
                <span>Node.js</span>
                <strong>{{ versions?.node || '—' }}</strong>
              </div>
              <div class="system-fact">
                <span>{{ $t('about.system.arch') }}</span>
                <strong>{{ versions?.arch || '—' }}</strong>
              </div>
              <div class="system-fact">
                <span>{{ $t('about.system.os') }}</span>
                <strong>{{ versions?.osRelease || '—' }}</strong>
              </div>
            </div>

            <div class="about-links">
              <el-button text @click="openHomepage">
                <template #icon>
                  <i class="i-ph-github-logo"></i>
                </template>
                {{ $t('about.links.source') }}
              </el-button>
              <el-button text @click="openLicense">
                <template #icon>
                  <i class="i-ph-scales"></i>
                </template>
                {{ $t('about.links.license') }}
              </el-button>
            </div>
          </div>
        </div>
      </section>

      <section class="surface-card surface-card--pad release-center animate-in">
        <div class="section-heading">
          <div>
            <div class="section-title">
              <span class="section-icon"><i class="i-ph-git-tag"></i></span>
              {{ $t('about.releases.title') }}
            </div>
            <div class="section-subtitle mt-1">
              {{ $t('about.releases.subtitle') }}
            </div>
          </div>
          <div class="release-center__actions">
            <span v-if="releasesState.releases.length" class="badge-pill">
              {{ releasesState.releases.length }}
            </span>
            <el-button text :loading="releasesState.loading" @click="refreshReleases">
              <template #icon>
                <i class="i-ph-arrows-clockwise"></i>
              </template>
              {{ $t('about.releases.refresh') }}
            </el-button>
          </div>
        </div>

        <div v-if="releasesState.error" class="release-alert">
          <i class="i-ph-warning-circle"></i>
          <span>{{ $t('about.releases.error') }}</span>
          <el-button link type="primary" @click="refreshReleases">
            {{ $t('about.releases.retry') }}
          </el-button>
        </div>

        <div v-if="releasesState.loading && !releasesState.releases.length" class="release-empty">
          <i class="i-ph-circle-notch animate-spin"></i>
          {{ $t('about.releases.loading') }}
        </div>

        <div v-else-if="!releasesState.releases.length" class="release-empty">
          <i class="i-ph-package"></i>
          {{ $t('about.releases.empty') }}
        </div>

        <div v-else class="release-list">
          <article
            v-for="(release, index) in releasesState.releases"
            :key="release.id"
            class="release-item"
          >
            <div class="release-item__head">
              <div class="release-item__version">
                <span class="release-tag mono">{{ release.tag }}</span>
                <span v-if="index === 0" class="badge-pill is-success">
                  {{ $t('about.releases.latest') }}
                </span>
                <span v-if="isCurrentRelease(release)" class="badge-pill">
                  {{ $t('about.releases.current') }}
                </span>
                <span v-if="release.prerelease" class="badge-pill is-warning">
                  {{ $t('about.releases.prerelease') }}
                </span>
              </div>
              <span class="release-item__date">{{ formatReleaseDate(release.publishedAt) }}</span>
            </div>

            <div class="release-item__title">
              {{ release.name }}
            </div>

            <div class="release-item__actions">
              <el-button
                v-for="asset in release.downloads"
                :key="asset.name"
                size="small"
                plain
                @click="downloadReleaseAsset(asset)"
              >
                <template #icon>
                  <i class="i-ph-download-simple"></i>
                </template>
                {{ $t(asset.labelKey) }}
                <span v-if="formatReleaseSize(asset.size)" class="release-asset-size">
                  {{ formatReleaseSize(asset.size) }}
                </span>
              </el-button>
              <el-button size="small" text @click="openRelease(release)">
                <template #icon>
                  <i class="i-ph-github-logo"></i>
                </template>
                {{ $t('about.releases.open') }}
              </el-button>
            </div>
          </article>
        </div>
      </section>

      <footer class="about-footer">
        <span>{{ copyright }}</span>
        <span class="about-footer__dot"></span>
        <span>{{ $t('about.footer.built') }}</span>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { name as appName, version } from '/package.json'

const telegramUrl = 'https://t.me/SourceForging'
const supportEmail = 'mwings740@gmail.com'
const shamCashId = '963793dbb5e910b81683981b2c8fd9f6'
const homepage = 'https://github.com/mstfyrla9-ship-it/escrcpggg'

const { state: updateState, checkForUpdate, openDialog } = useAppUpdate()
const {
  state: releasesState,
  loadReleases,
  isCurrentRelease,
  formatReleaseDate,
  formatReleaseSize,
  downloadReleaseAsset,
  openRelease,
} = useAppReleases()
const systemStore = useSystemStore()
const operationsStore = useOperationsStore()
const { language } = useI18n()

const copied = ref(false)
const versions = computed(() => systemStore.versions)
let copiedTimer = null

const copyright = computed(() => {
  const year = new Date().getFullYear()
  return `© ${year} ${appName}. ${window.t('about.copyright')}`
})

const platformLabel = computed(() => {
  const platform = (systemStore.versions?.platform || navigator.platform || '').toLowerCase()

  if (platform.includes('win')) {
    return 'Windows'
  }

  if (platform.includes('mac') || platform.includes('darwin')) {
    return 'macOS'
  }

  return 'Linux'
})

const updateButtonText = computed(() => {
  if (updateState.downloading && updateState.percent) {
    return `${window.t('about.update.progress')}... ${updateState.percent.toFixed(1)}%`
  }

  if (updateState.updateAvailable) {
    return window.t('about.update.available', { version: updateState.latestVersion })
  }

  return window.t('about.update.check')
})

const updateStatusText = computed(() => {
  if (updateState.checking) {
    return window.t('about.update.checking')
  }

  if (updateState.updateAvailable) {
    return window.t('about.update.available.short', { version: updateState.latestVersion })
  }

  return window.t('about.update.up-to-date')
})

const docsUrl = computed(() => {
  const localePath = {
    'zh-CN': 'zhHans/',
  }[language.value] || ''

  return `https://viarotel.eu.org/${localePath}`
})

function openExternal(url) {
  return window.$preload.ipcRenderer.invoke('open-external', url)
}

function openTelegram() {
  openExternal(telegramUrl)
}

function openEmail() {
  openExternal(`mailto:${supportEmail}`)
}

function openDocs() {
  openExternal(docsUrl.value)
}

function openHomepage() {
  openExternal(homepage)
}

function openLicense() {
  openExternal('https://www.apache.org/licenses/LICENSE-2.0')
}

function handleUpdate() {
  if (updateState.updateAvailable) {
    openDialog()
    return
  }

  checkForUpdate()
}

function refreshReleases() {
  return loadReleases({ force: true })
}

async function copyShamCashId() {
  try {
    let copiedToClipboard = false

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shamCashId)
        copiedToClipboard = true
      }
      catch {}
    }

    if (!copiedToClipboard && window.$preload.clipboard?.writeText) {
      await window.$preload.clipboard.writeText(shamCashId)
      copiedToClipboard = true
    }

    if (!copiedToClipboard) {
      const textarea = document.createElement('textarea')
      textarea.value = shamCashId
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      copiedToClipboard = document.execCommand('copy')
      document.body.removeChild(textarea)
    }

    if (!copiedToClipboard) {
      throw new Error('Clipboard unavailable')
    }

    copied.value = true
    ElMessage.success({
      message: window.t('about.support.copy.success'),
      duration: 2600,
      grouping: true,
    })

    operationsStore.add('copy', window.t('operations.copy'), shamCashId)

    if (copiedTimer) {
      clearTimeout(copiedTimer)
    }

    copiedTimer = setTimeout(() => {
      copied.value = false
    }, 3000)

    return true
  }
  catch (error) {
    ElMessage.error(error?.message || window.t('about.support.copy.error'))
    return false
  }
}

onMounted(() => {
  systemStore.loadVersions()
  loadReleases()
})

onBeforeUnmount(() => {
  if (copiedTimer) {
    clearTimeout(copiedTimer)
  }
})
</script>

<style scoped>
.about-hero {
  align-items: center;
}

.about-hero__actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: none;
}

.about-hero__actions .el-button {
  margin: 0;
}

.about-update-status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 11px;
  font-size: 11.5px;
  color: var(--app-text-soft);
  background: var(--app-surface-muted);
  border: 1px solid var(--app-border);
}

.donation-contact {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.donation-contact .info-row:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.08);
}

.donation-contact .info-row__label {
  color: rgba(235, 246, 243, 0.52);
}

.donation-contact .info-row__icon {
  color: var(--app-accent);
  background: rgba(217, 164, 65, 0.12);
}

.about-links {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
}

.about-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 6px 0 10px;
  font-size: 11px;
  color: var(--app-muted);
  flex-wrap: wrap;
}

.about-footer__dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--app-border-strong);
}

.release-center {
  margin-top: 18px;
}

.release-center__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.release-alert {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  padding: 10px 12px;
  border-radius: 11px;
  font-size: 11.5px;
  color: var(--app-text-soft);
  background: var(--app-warning-soft, rgba(217, 164, 65, 0.1));
  border: 1px solid var(--app-border);
}

.release-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 90px;
  font-size: 12px;
  color: var(--app-muted);
}

.release-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 12px;
}

.release-item {
  padding: 16px;
  border-radius: var(--app-radius-sm);
  background: var(--app-surface-muted);
  border: 1px solid var(--app-border);
  transition:
    border-color 0.22s ease,
    transform 0.22s ease;
}

.release-item:hover {
  border-color: color-mix(in srgb, var(--app-primary) 30%, var(--app-border));
  transform: translateY(-1px);
}

.release-item__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.release-item__version {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.release-tag {
  font-size: 12px;
  font-weight: 700;
  color: var(--app-primary);
}

.release-item__date {
  flex: none;
  font-size: 10.5px;
  color: var(--app-muted);
  white-space: nowrap;
}

.release-item__title {
  margin-top: 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
}

.release-item__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.release-item__actions .el-button {
  margin: 0;
}

.release-asset-size {
  margin-inline-start: 3px;
  font-size: 10px;
  color: var(--app-muted);
}

@media (max-width: 1080px) {
  .about-hero {
    flex-wrap: wrap;
  }

  .about-hero__actions {
    flex-direction: row;
    width: 100%;
  }
}
</style>
