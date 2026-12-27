// Lists every clip the content needs as JSON: [{ id, text, voice }]

import { readdirSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'

const dir = new URL('../../content/units/', import.meta.url)
const exams = parse(readFileSync(new URL('../../content/exams.yaml', import.meta.url), 'utf8'))
const figures = parse(readFileSync(new URL('../../content/figures.yaml', import.meta.url), 'utf8'))
const other = (voice) => (voice === 'marco' ? 'giulia' : 'marco')

const hash = (text) => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7)

/** Hängt nur an der ID, damit neue Inhalte keine alten Clips ändern. */
const voiceOf = (id) => {
  if (hash(id) % 2) return 'marco'
  return hash(`${id}.`) % 4 < 2 ? 'giulia' : 'sofia'
}

const unitClips = readdirSync(dir)
  .filter((file) => file.endsWith('.yaml'))
  .sort()
  .flatMap((file) => {
    const { id: unit, lessons, dialog, story, listening, reading, tell } = parse(readFileSync(new URL(file, dir), 'utf8'))
    const items = [...lessons.flatMap((lesson) => [...lesson.words, ...lesson.sentences]), ...reading.words]
    const reader = voiceOf(`${unit}.reading`)
    return [
      ...items.map((item) => ({ id: `${unit}.${item.id}`, text: item.it, voice: voiceOf(`${unit}.${item.id}`) })),
      ...dialog.turns.map((turn, i) => ({
        id: `${unit}.dialog-${i + 1}`,
        text: turn.options ? turn.options[0] : turn.it,
        voice: turn.options ? other(dialog.partner) : dialog.partner,
      })),
      ...story.lines.map((line, i) => ({ id: `${unit}.story-${i + 1}`, text: line.it, voice: line.voice ?? 'giulia' })),
      ...(listening?.lines ?? []).map((line, i) => ({ id: `${unit}.listening-${i + 1}`, text: line.it, voice: line.voice ?? 'giulia' })),
      ...reading.lines.map((line, i) => ({ id: `${unit}.reading-${i + 1}`, text: line.it, voice: reader })),
      ...(tell?.lines ?? []).map((line, i) => ({ id: `${unit}.tell-${i + 1}`, text: line.it, voice: tell.voice })),
    ]
  })

const examClips = exams.flatMap(({ stage, ...parts }) =>
  Object.entries(parts).flatMap(([part, { voice, lines }]) => lines.map((line, i) => ({ id: `exam-${stage}.${part}-${i + 1}`, text: line.it, voice }))),
)

process.stdout.write(JSON.stringify([...unitClips, ...examClips, ...figures.map(({ voice, it }) => ({ id: `figure.${voice}`, text: it, voice }))]))
