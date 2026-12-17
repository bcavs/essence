// Browser builds read ordinary URLs. The iOS packager supplies local data URLs
// for every resource so WebGL textures also work on WebKit's opaque file origin.
const assets = typeof ESSENCE_ASSETS === 'undefined' ? null : ESSENCE_ASSETS
export const artwork = name => assets ? assets[name] : 'art/' + name + '.webp'

const bridge = () => globalThis.webkit?.messageHandlers?.essence
export const isApp = () => !!bridge()
export function signal(event) {
  bridge()?.postMessage({event})
}

export function readProgress() {
  if (!isApp() || !globalThis.essenceRestore) return null
  const bytes = Uint8Array.from(atob(globalThis.essenceRestore), char => char.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

export const journalKey = 'essence-journal-v1'
export function writeProgress(key, workshop, journal) {
  if (isApp()) {
    // Send one snapshot per completed action. Intermediate draws never spend units.
    bridge().postMessage({event:'save', json:JSON.stringify({workshop, journal})})
    return
  }
  localStorage.setItem(key, JSON.stringify(workshop))
  localStorage.setItem(journalKey, JSON.stringify(journal))
}
