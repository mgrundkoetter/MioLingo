import '@fontsource-variable/manrope'
import './start.css'
import { apps, START, type AppInfo } from '../src/apps'
import { isInstalled } from '../src/platform/install'
import { lastLanguage, loadLanguage, markShared } from '../src/platform/languages'

const find = <T extends Element>(selector: string) => document.querySelector<T>(selector)!

function choose() {
  const form = find<HTMLFormElement>('form')
  const button = find<HTMLButtonElement>('button')
  const status = find('[role="status"]')
  const bar = find<HTMLProgressElement>('progress')

  const boxes = apps.map((app) => {
    const label = document.createElement('label')
    const box = Object.assign(document.createElement('input'), { type: 'checkbox' })
    const flag = Object.assign(document.createElement('span'), { className: 'flag', textContent: app.flag })
    flag.setAttribute('aria-hidden', 'true')
    label.append(box, flag, app.language)
    find('.languages').append(label)
    return { app, box }
  })
  const update = () => (button.disabled = !boxes.some(({ box }) => box.checked))
  const lock = (on: boolean) => boxes.forEach(({ box }) => (box.disabled = on))

  const load = async (chosen: AppInfo[]) => {
    lock(true)
    button.disabled = true
    bar.hidden = false
    try {
      for (const app of chosen) {
        status.textContent = `${app.language} wird geladen, bitte lass die App offen …`
        bar.value = 0
        await loadLanguage(app, (percent) => (bar.value = percent))
      }
      location.replace(chosen[0]!.path)
    } catch {
      status.textContent = 'Das Laden hat nicht geklappt. Prüfe deine Verbindung und versuch es noch einmal.'
      bar.hidden = true
      lock(false)
      update()
    }
  }

  form.addEventListener('change', update)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    void load(boxes.filter(({ box }) => box.checked).map(({ app }) => app))
  })

  // Nach „Zurück“ stellt der Browser die Seite wieder her, wie sie war.
  window.addEventListener('pageshow', () => {
    lock(false)
    bar.hidden = true
    status.textContent = ''
    update()
  })
  find<HTMLElement>('main').hidden = false
}

if (isInstalled()) markShared()
navigator.serviceWorker?.register(`${START}sw.js`).catch(() => {})

// Alte Lesezeichen nennen die Seite der italienischen App hinter dem #.
const last = lastLanguage()
if (last) location.replace(last.path + (last.code === 'it' ? location.hash : ''))
else choose()
