import { version as currentVersion } from '/package.json'

const RELEASES_URL = 'https://api.github.com/repos/mstfyrla9-ship-it/escrcpggg/releases?per_page=8'
const CACHE_TTL = 5 * 60 * 1000

const state = reactive({
  releases: [],
  loading: false,
  error: '',
  updatedAt: 0,
})

let request = null

function normalizeVersion(value = '') {
  return String(value).replace(/^v/i, '').split('-')[0]
}

function findAsset(assets, candidates) {
  return candidates
    .map(pattern => assets.find(asset => pattern.test(asset.name)))
    .find(Boolean)
}

function normalizeRelease(release) {
  const assets = Array.isArray(release.assets) ? release.assets : []

  const downloads = [
    {
      labelKey: 'about.releases.setup',
      asset: findAsset(assets, [/-win-setup-x64\.exe$/i, /-win-setup\.exe$/i]),
    },
    {
      labelKey: 'about.releases.portable',
      asset: findAsset(assets, [/-win-portable-x64\.exe$/i, /-win-portable\.exe$/i]),
    },
    {
      labelKey: 'about.releases.zip',
      asset: findAsset(assets, [/-win-x64\.zip$/i, /-win\.zip$/i]),
    },
  ]
    .filter(item => item.asset)
    .map(item => ({
      labelKey: item.labelKey,
      name: item.asset.name,
      size: item.asset.size,
      url: item.asset.browser_download_url,
    }))

  return {
    id: release.id,
    tag: release.tag_name,
    name: release.name || release.tag_name,
    url: release.html_url,
    publishedAt: release.published_at,
    prerelease: Boolean(release.prerelease),
    downloads,
  }
}

async function loadReleases({ force = false } = {}) {
  if (!force && state.updatedAt && Date.now() - state.updatedAt < CACHE_TTL) {
    return state.releases
  }

  if (request) {
    return request
  }

  state.loading = true
  state.error = ''

  request = (async () => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)

    try {
      const response = await fetch(RELEASES_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/vnd.github+json' },
      })

      if (!response.ok) {
        throw new Error(`GitHub releases request failed with status ${response.status}`)
      }

      const value = await response.json()

      if (!Array.isArray(value)) {
        throw new TypeError('Invalid GitHub releases response')
      }

      state.releases = value
        .filter(release => release && !release.draft)
        .map(normalizeRelease)
      state.updatedAt = Date.now()

      return state.releases
    }
    catch (error) {
      state.error = error?.name === 'AbortError'
        ? 'GitHub releases request timed out'
        : (error?.message || String(error))
      console.warn('releases.load.error', state.error)
      return state.releases
    }
    finally {
      clearTimeout(timeout)
      state.loading = false
      request = null
    }
  })()

  return request
}

function isCurrentRelease(release) {
  return normalizeVersion(release?.tag) === normalizeVersion(currentVersion)
}

function formatReleaseDate(value) {
  if (!value) {
    return '—'
  }

  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(value))
  }
  catch {
    return value
  }
}

function formatReleaseSize(bytes) {
  const value = Number(bytes)

  if (!Number.isFinite(value) || value <= 0) {
    return ''
  }

  if (value < 1024 * 1024) {
    return `${Math.round(value / 1024)} KB`
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

function downloadReleaseAsset(asset) {
  if (!asset?.url) {
    return Promise.resolve(false)
  }

  return window.$preload.ipcRenderer
    .invoke('open-external', asset.url)
    .catch((error) => {
      ElMessage.error(error?.message || window.t('about.releases.download.error'))
      return false
    })
}

function openRelease(release) {
  if (!release?.url) {
    return Promise.resolve(false)
  }

  return window.$preload.ipcRenderer
    .invoke('open-external', release.url)
    .catch((error) => {
      ElMessage.error(error?.message || window.t('about.releases.download.error'))
      return false
    })
}

export function useAppReleases() {
  return {
    state,
    loadReleases,
    isCurrentRelease,
    formatReleaseDate,
    formatReleaseSize,
    downloadReleaseAsset,
    openRelease,
  }
}
