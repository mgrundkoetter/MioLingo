// Lists every clip the content needs as JSON: [{ id, text, voice }]

import { existsSync } from 'node:fs'
import { appOf, code, packDir, readContent, readUnits } from '../pack.mjs'

const { other, voiceOf } = await import(`../../sprachen/${code}/cast.mjs`)
const { narrator } = appOf()
const exams = existsSync(`${packDir()}exams.yaml`) ? readContent('exams.yaml') : []
const figures = readContent('figures.yaml')

const unitClips = readUnits().flatMap(({ id: unit, lessons, dialog, story, listening, reading, tell }) => {
  const items = [...lessons.flatMap((lesson) => [...lesson.words, ...lesson.sentences]), ...reading.words]
  const spoken = (part, lines, voice) => lines.map((line, i) => ({ id: `${unit}.${part}-${i + 1}`, text: line.text, voice: line.voice ?? voice }))
  return [
    ...items.map((item) => ({ id: `${unit}.${item.id}`, text: item.text, voice: voiceOf(`${unit}.${item.id}`) })),
    ...dialog.turns.map((turn, i) => ({
      id: `${unit}.dialog-${i + 1}`,
      text: turn.options ? turn.options[0] : turn.text,
      voice: turn.options ? other(dialog.partner) : dialog.partner,
    })),
    ...spoken('story', story.lines, narrator),
    ...spoken('listening', listening.lines, narrator),
    ...spoken('reading', reading.lines, voiceOf(`${unit}.reading`)),
    ...(tell ? spoken('tell', tell.lines, tell.voice) : []),
  ]
})

const examClips = exams.flatMap(({ stage, ...parts }) =>
  Object.entries(parts).flatMap(([part, { voice, lines }]) => lines.map((line, i) => ({ id: `exam-${stage}.${part}-${i + 1}`, text: line.text, voice }))),
)

process.stdout.write(JSON.stringify([...unitClips, ...examClips, ...figures.map(({ voice, text }) => ({ id: `figure.${voice}`, text, voice }))]))
