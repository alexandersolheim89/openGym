import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { METRICS, activityDays, bmiOf, goalsOf, lastGarminAt, metricSeries, metricStatus, readiness, trainingWeeks, usualWeek } from './health-status.js'

const TODAY = '2026-12-22'
const dayAgo = n => { const x = new Date(TODAY + 'T12:00:00'); x.setDate(x.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
const entry = (n, vals, t = 1000 - n) => ({ d: dayAgo(n), t, other: Object.entries(vals).map(([id, value]) => ({ id, name: id, value, unit: 'none' })) })
const NORMAL = { gm_sleepscore: 80, gm_sleep: 7.5, gm_hrv: 60, gm_rhr: 50, gm_bb: 80 }
// `days` ordinary days before today, then today's own numbers
const state = (today, days = 14) => ({ measurements: [...Array.from({ length: days }, (_, i) => entry(days - i, NORMAL)), ...(today ? [entry(0, today)] : [])] })

describe('metricStatus', () => {
  it('compares the latest reading with the days before it', () => {
    expect(metricStatus(state({ ...NORMAL, gm_rhr: 57 }), 'gm_rhr', TODAY)).toEqual({ id: 'gm_rhr', value: 57, d: TODAY, usual: 50, off: true })
  })
  it('leaves small differences and better readings alone', () => {
    expect(metricStatus(state({ gm_rhr: 53 }), 'gm_rhr', TODAY).off).toBe(false)
    expect(metricStatus(state({ gm_rhr: 40 }), 'gm_rhr', TODAY).off).toBe(false)
    expect(metricStatus(state({ gm_hrv: 55 }), 'gm_hrv', TODAY).off).toBe(false)
    expect(metricStatus(state({ gm_hrv: 50 }), 'gm_hrv', TODAY).off).toBe(true)
  })
  it('allows for the usual swing of someone whose numbers vary', () => {
    const S = { measurements: [...Array.from({ length: 14 }, (_, i) => entry(14 - i, { gm_rhr: i % 2 ? 42 : 58 })), entry(0, { gm_rhr: 56 })] }
    expect(metricStatus(S, 'gm_rhr', TODAY).off).toBe(false)
  })
  it('has no normal before seven earlier days, nor from days long gone', () => {
    expect(metricStatus(state({ gm_rhr: 70 }, 6), 'gm_rhr', TODAY)).toMatchObject({ usual: null, off: false })
    expect(metricStatus(state({ gm_rhr: 70 }, 7), 'gm_rhr', TODAY).off).toBe(true)
    const old = { measurements: [...Array.from({ length: 10 }, (_, i) => entry(60 - i, NORMAL)), entry(0, { gm_rhr: 70 })] }
    expect(metricStatus(old, 'gm_rhr', TODAY).usual).toBeNull()
  })
  it('reads steps from the last finished day', () => {
    const S = { measurements: [entry(1, { gm_steps: 9000 }), entry(0, { gm_steps: 300 })] }
    expect(metricStatus(S, 'gm_steps', TODAY)).toMatchObject({ value: 9000, d: dayAgo(1) })
  })
  it('is null without a reading, and ignores other custom fields', () => {
    expect(metricStatus({}, 'gm_rhr', TODAY)).toBeNull()
    expect(metricSeries({ measurements: [entry(0, { grip: 40 })] }, 'gm_rhr')).toEqual([])
  })
})

describe('readiness', () => {
  it('goes from good to easy with the number of readings that are off', () => {
    expect(readiness(state(NORMAL), TODAY)).toEqual({ level: 'good', off: [] })
    expect(readiness(state({ ...NORMAL, gm_hrv: 40 }), TODAY)).toEqual({ level: 'mixed', off: ['gm_hrv'] })
    expect(readiness(state({ ...NORMAL, gm_hrv: 40, gm_rhr: 60 }), TODAY)).toEqual({ level: 'easy', off: ['gm_hrv', 'gm_rhr'] })
  })
  it('counts one bad night once, and uses the hours without a score', () => {
    expect(readiness(state({ ...NORMAL, gm_sleep: 4, gm_sleepscore: 40 }), TODAY)).toEqual({ level: 'mixed', off: ['gm_sleepscore'] })
    const { gm_sleepscore: _, ...noScore } = NORMAL
    expect(readiness(state({ ...noScore, gm_sleep: 4 }), TODAY)).toEqual({ level: 'mixed', off: ['gm_sleep'] })
  })
  it('counts yesterday\'s stress, but not on its own and not an older day\'s', () => {
    const S = (stress, ago = 1) => ({ measurements: [...Array.from({ length: 14 }, (_, i) => entry(14 - i, { ...NORMAL, ...(14 - i > ago ? { gm_stress: 30 } : 14 - i === ago ? { gm_stress: stress } : {}) })), entry(0, { ...NORMAL, gm_stress: 90 })] })
    expect(readiness(S(55), TODAY)).toEqual({ level: 'mixed', off: ['gm_stress'] })
    expect(readiness(S(32), TODAY)).toEqual({ level: 'good', off: [] })
    expect(readiness(S(55, 2), TODAY)).toEqual({ level: 'good', off: [] })
    const noToday = S(55); noToday.measurements.pop()
    expect(readiness(noToday, TODAY).level).toBe('none')
  })
  it('says nothing about today from yesterday, or without a normal', () => {
    expect(readiness(state(null), TODAY).level).toBe('none')
    expect(readiness(state(NORMAL, 3), TODAY).level).toBe('learning')
    expect(readiness({}, TODAY).level).toBe('none')
  })
})

describe('lastGarminAt', () => {
  it('is the newest entry that carries a Garmin number', () => {
    expect(lastGarminAt({ measurements: [entry(2, { gm_steps: 1 }, 500), entry(1, { grip: 40 }, 900)] })).toBe(500)
    expect(lastGarminAt({ measurements: [] })).toBeNull()
    expect(lastGarminAt({ measurements: [entry(2, { gm_steps: 1 }, 500)], garmin: { at: 700 } })).toBe(700)
  })
})

describe('training weeks', () => {
  const w = (n, min, id = '0025', set = { w: 60, r: 8, done: true }) => {
    const start = new Date(dayAgo(n) + 'T17:00:00').getTime()
    return { id: 'w' + n + id, d: dayAgo(n), start, end: start + min * 60000, entries: [{ id, sets: [set] }] }
  }
  it('splits strength and cardio minutes into seven-day blocks ending today', () => {
    const weeks = trainingWeeks([w(0, 60), w(6, 30, '0685', { min: 30, speed: 10, done: true }), w(7, 45), w(400, 50)], TODAY, 4)
    expect(weeks.at(-1)).toMatchObject({ n: 2, strength: 60, cardio: 30 })
    expect(weeks.at(-2)).toMatchObject({ n: 1, strength: 45, cardio: 0 })
    expect(weeks[0].n).toBe(0)
  })
  it('counts a strength session the watch logged with time only as strength', () => {
    expect(trainingWeeks([w(1, 50, 'gmstrength', { min: 50, speed: 0, done: true })], TODAY).at(-1)).toMatchObject({ strength: 50, cardio: 0 })
  })
  it('averages the four weeks before this one, from the first workout on', () => {
    expect(usualWeek(trainingWeeks([w(0, 90), w(8, 60), w(15, 30)], TODAY))).toMatchObject({ n: 1, strength: 45 })
    expect(usualWeek(trainingWeeks([w(0, 90)], TODAY))).toBeNull()
    expect(usualWeek(trainingWeeks([], TODAY))).toBeNull()
  })
})

describe('activityDays', () => {
  const at = (n, id, set) => ({ id: 'a' + n + id, d: dayAgo(n), start: 1000, end: 1000 + 30 * 60000, entries: [{ id, sets: [set] }] })
  it('sums the minutes of each day, and the distance of runs only', () => {
    const days = activityDays([at(0, '0685', { min: 30, speed: 10, done: true }), at(0, '2258', { min: 30, speed: 5, done: true }), at(27, '0025', { w: 60, r: 8, done: true }), at(28, '0025', { done: true })], TODAY)
    expect(days).toHaveLength(28)
    expect(days.at(-1)).toEqual({ d: TODAY, n: 2, min: 60, km: 5 })
    expect(days[0]).toMatchObject({ d: dayAgo(27), n: 1, min: 30, km: 0 })
  })
})

describe('goalsOf', () => {
  // TODAY is a Tuesday
  const S = { measurements: [entry(2, { gm_int: 100, gm_steps: 12000 }), entry(1, { gm_int: 40, gm_steps: 9000 }), entry(0, { gm_int: 20, gm_steps: 10000 })],
    garmin: { d: TODAY, today: { steps: 10000 }, goals: { steps: 10000, intensity: 150 } } }
  it('counts the day against the day, and intensity over the week', () => {
    expect(goalsOf(S, TODAY)).toEqual([
      { id: 'gm_steps', value: 10000, goal: 10000, hit: 2 },
      { id: 'gm_int', value: 60, goal: 150, week: true, hit: null },
    ])
    expect(goalsOf({ ...S, weekStart: 0 }, TODAY)[1].value).toBe(160)
  })
  it('is empty for another day\'s detail and without any', () => {
    expect(goalsOf({ ...S, garmin: { ...S.garmin, d: dayAgo(1) } }, TODAY)).toEqual([])
    expect(goalsOf({}, TODAY)).toEqual([])
  })
})

it('works out the BMI', () => {
  expect(bmiOf(81, 180)).toBe(25)
  expect(bmiOf(81, null)).toBeNull()
})

it('knows every field garmin-sync writes', () => {
  const py = readFileSync(new URL('../../../treningsapp/garmin-sync/garmin_sync.py', import.meta.url), 'utf8')
  const fields = [...py.match(/HEALTH_FIELDS = \[([\s\S]*?)\n\]/)[1].matchAll(/\("(gm_\w+)"/g)].map(m => m[1])
  expect(METRICS.map(m => m.id).sort()).toEqual(fields.sort())
})
