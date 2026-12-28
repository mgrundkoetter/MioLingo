import { describe, expect, it } from 'vitest'
import { paths, units } from '../../src/content'
import { isAccepted } from '../../src/core/answer'
import { chooseTopic, courseOf, pathOf, topicOf } from '../../src/core/path'
import { emptyProgress, type Progress } from '../../src/core/progress'
import { seeded } from '../../src/core/random'
import { buildSession, nextLesson, nextUp, unitsToKeep } from '../../src/core/session'

const today = '2026-12-28'
const atSchool: Progress = { ...emptyProgress(), path: 'school' }
const school = pathOf(paths, atSchool)
const done = (progress: Progress, ids: string[]): Progress => ({ ...progress, lessons: { ...progress.lessons, ...Object.fromEntries(ids.map((id) => [id, today])) } })

describe('Schulpfad', () => {
  it('gilt erst nach der Auswahl', () => {
    expect(pathOf(paths, emptyProgress()).id).toBe('travel')
    expect(school.id).toBe('school')
    expect(paths[0]!.units.some((u) => u.schoolOnly)).toBe(false)
  })

  it('beginnt vorn und folgt der Reihenfolge der Klassen', () => {
    const { units, topic } = courseOf(school, atSchool)
    expect(nextLesson(units, atSchool, topic)?.unitId).toBe('my-school')
    const after = done(atSchool, school.units[0]!.lessons.map((l) => l.id))
    expect(nextLesson(units, after, topic)?.unitId).toBe('family-and-pets')
  })

  it('stellt das Thema aus dem Unterricht nach vorn und macht dahinter weiter', () => {
    const progress = chooseTopic(atSchool, 'past-progressive')
    const { units, topic } = courseOf(school, progress)
    expect(nextUp(units, progress, today, topic).lesson?.id).toBe(topic[0]!.id)
    const after = done(progress, topic.map((l) => l.id))
    expect(nextLesson(units, after, topic)?.unitId).toBe('stormy-coast')
    expect(new Set(units)).toEqual(new Set(school.units))
  })

  it('kennt auch Themen, deren Lektionen nicht im Pfad liegen', () => {
    const progress = chooseTopic(atSchool, 'conditional-2')
    const course = courseOf(school, progress)
    expect(topicOf(school, progress)?.lessons[0]?.unitId).toBe('dreams')
    expect(nextLesson(course.units, progress, course.topic)?.unitId).toBe('dreams')
    expect(unitsToKeep(units, progress, course).map((u) => u.id)).toContain('dreams')
  })

  it('übt vor der Klassenarbeit nur das Thema', () => {
    const topic = school.topics.grammar.find((t) => t.id === 'simple-past')!
    const session = buildSession(units, atSchool, today, { kind: 'topic', lessons: topic.lessons }, seeded(1))
    expect(session.steps.length).toBeGreaterThan(5)
    expect(session).not.toHaveProperty('lesson')
    const ids = session.steps.flatMap((s) => ('item' in s ? [s.item.id] : []))
    expect(ids.length).toBeGreaterThan(0)
    expect(ids.filter((id) => !id.startsWith('my-weekend.'))).toEqual([])
  })

  it('wertet einen fehlenden Apostroph als Fehler', () => {
    expect(isAccepted('accent')).toBe(true)
    expect(isAccepted('accent', true)).toBe(false)
  })
})
