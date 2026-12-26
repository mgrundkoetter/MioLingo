// Lists every clip the content needs as JSON: [{ id, text, voice }]

import { readdirSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'

const dir = new URL('../../content/units/', import.meta.url)
const other = (voice) => (voice === 'marco' ? 'giulia' : 'marco')

/** Hängt nur an der ID, damit neue Inhalte keine alten Clips ändern. */
const voiceOf = (id) => ([...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7) % 2 ? 'marco' : 'giulia')

const clips = readdirSync(dir)
  .filter((file) => file.endsWith('.yaml'))
  .sort()
  .flatMap((file) => {
    const { id: unit, lessons, dialog, story, listening, tell } = parse(readFileSync(new URL(file, dir), 'utf8'))
    const items = lessons.flatMap((lesson) => [...lesson.words, ...lesson.sentences])
    return [
      ...items.map((item) => ({ id: `${unit}.${item.id}`, text: item.it, voice: voiceOf(`${unit}.${item.id}`) })),
      ...dialog.turns.map((turn, i) => ({
        id: `${unit}.dialog-${i + 1}`,
        text: turn.options ? turn.options[0] : turn.it,
        voice: turn.options ? other(dialog.partner) : dialog.partner,
      })),
      ...story.lines.map((line, i) => ({ id: `${unit}.story-${i + 1}`, text: line.it, voice: line.voice ?? 'giulia' })),
      ...(listening?.lines ?? []).map((line, i) => ({ id: `${unit}.listening-${i + 1}`, text: line.it, voice: line.voice ?? 'giulia' })),
      ...(tell?.lines ?? []).map((line, i) => ({ id: `${unit}.tell-${i + 1}`, text: line.it, voice: tell.voice })),
    ]
  })

process.stdout.write(JSON.stringify(clips))
