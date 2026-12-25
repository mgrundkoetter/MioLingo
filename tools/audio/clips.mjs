// Lists every clip the content needs as JSON: [{ id, text, voice }]

import { readdirSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'

const dir = new URL('../../content/units/', import.meta.url)

// Ein neuer Name erzwingt, dass alle Clips neu entstehen.
const VOICE = 'it_IT-serena-high'

const clips = readdirSync(dir)
  .filter((file) => file.endsWith('.yaml'))
  .sort()
  .flatMap((file) => {
    const unit = parse(readFileSync(new URL(file, dir), 'utf8'))
    return unit.lessons.flatMap((lesson) =>
      [...lesson.words, ...lesson.sentences].map((item) => ({
        id: `${unit.id}.${item.id}`,
        text: item.it,
        voice: VOICE,
      })),
    )
  })

process.stdout.write(JSON.stringify(clips))
