import './ui/style.css'
import './ui/hud.css'
import './ui/tracker.css'
import { Game } from './core/game.js'

function fail(e) {
  const splash = document.getElementById('splash')
  splash.hidden = false
  splash.querySelector('p').textContent = 'Не удалось открыть игру. ' + e.message
  console.error(e)
}
try {
  const game = new Game()
  if (import.meta.env.DEV) window.orlandina = game
  game.init().catch(fail)
} catch (e) {
  fail(e)
}
