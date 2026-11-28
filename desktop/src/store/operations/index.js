import { defineStore } from 'pinia'
import dayjs from 'dayjs'

const STORE_KEY = 'operations.list'
const MAX_ITEMS = 120

const templates = {
  mirror: { icon: 'i-ph-monitor-play', tone: 'primary' },
  screenshot: { icon: 'i-ph-camera', tone: 'primary' },
  record: { icon: 'i-ph-record', tone: 'danger' },
  install: { icon: 'i-ph-package', tone: 'primary' },
  connect: { icon: 'i-ph-plugs-connected', tone: 'success' },
  disconnect: { icon: 'i-ph-plug', tone: 'warning' },
  settings: { icon: 'i-ph-gear-six', tone: 'primary' },
  copy: { icon: 'i-ph-copy', tone: 'primary' },
  update: { icon: 'i-ph-cloud-arrow-down', tone: 'primary' },
  error: { icon: 'i-ph-warning-circle', tone: 'danger' },
  device: { icon: 'i-ph-device-mobile', tone: 'primary' },
  file: { icon: 'i-ph-folder-simple', tone: 'primary' },
  terminal: { icon: 'i-ph-terminal-window', tone: 'primary' },
  system: { icon: 'i-ph-cpu', tone: 'primary' },
}

function read() {
  try {
    return window.$preload.store.get(STORE_KEY) || []
  }
  catch {
    return []
  }
}

export const useOperationsStore = defineStore('app-operations', () => {
  const list = ref(read())

  function persist() {
    const value = JSON.parse(JSON.stringify(list.value.slice(0, MAX_ITEMS)))
    window.$preload.store.set(STORE_KEY, value)
  }

  function add(type, title, detail = '', status = 'success') {
    if (!title) {
      return false
    }

    const meta = templates[type] || templates.system

    list.value.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      icon: meta.icon,
      tone: status === 'error' ? 'danger' : status === 'warning' ? 'warning' : meta.tone,
      title,
      detail,
      status,
      time: dayjs().toISOString(),
    })

    if (list.value.length > MAX_ITEMS) {
      list.value = list.value.slice(0, MAX_ITEMS)
    }

    persist()
    return true
  }

  function remove(id) {
    list.value = list.value.filter(item => item.id !== id)
    persist()
  }

  function clear() {
    list.value = []
    persist()
  }

  function reload() {
    list.value = read()
  }

  const recent = computed(() => list.value.slice(0, 8))

  const todayCount = computed(() => {
    const today = dayjs().format('YYYY-MM-DD')
    return list.value.filter(item => dayjs(item.time).format('YYYY-MM-DD') === today).length
  })

  return {
    list,
    recent,
    todayCount,
    add,
    remove,
    clear,
    reload,
  }
})
