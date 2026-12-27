// The normal build streams files from ./art and ./audio. In the portable
// file a non-executable script block supplies exactly the same bytes.
let assets
export function assetURL(path) {
  if (assets === undefined) {
    const data = document.getElementById('game-assets')
    assets = data ? JSON.parse(data.textContent) : null
    data?.remove()
  }
  if (!assets) return './' + path
  if (path === 'art/logo.webp') return document.querySelector('#splash img').src
  const url = assets[path]
  if (!url) throw new Error('В сборке отсутствует файл ' + path)
  return url
}

export function embeddedWorker() {
  const source = document.getElementById('game-physics')
  if (!source) return null
  const url = URL.createObjectURL(new Blob([source.textContent], { type: 'text/javascript' }))
  // Vite emits a self-contained IIFE. A classic blob worker also works
  // on file URLs when cross-origin module loading has been disabled.
  try {
    return new Worker(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}
