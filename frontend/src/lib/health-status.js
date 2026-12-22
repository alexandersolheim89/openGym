// The Health page (views/HealthStatus.jsx): the day's Garmin numbers against the person's own
// normal, and the training of the last weeks. The numbers come in as custom measurements with
// fixed ids, written by treningsapp/garmin-sync (HEALTH_FIELDS there; change both together).
//
// Pure: reads the state, decides nothing about the plan. The rules:
//   - "Normal" is the average of the 28 days before a reading, and needs 7 of them.
//   - A reading is "off" only when it is worse than normal by more than the usual day-to-day
//     swing (one standard deviation) and by more than a floor, so a very steady person is not
//     told off for one beat.
//   - Sleep counts once in the verdict: the score, or the hours on a day without one.
//   - Steps, stress and the other `wholeDay` numbers grow through the day, so they are read from
//     the last finished day. Yesterday's stress counts in today's verdict.
//
// The latest day also comes in detail, as `S.garmin` (detail_for_day in garmin-sync): curves, sleep
// stages, goals and the numbers right now. Every part of it may be missing.
import { modeOf, workoutDay, workoutDuration } from './history.js'
import { measurementValue } from './measurements.js'
import { startOfWeek, isoOf, weekStartOf } from './format.js'

const DAY = 86400000
export const BASE_DAYS = 28
export const BASE_MIN = 7
export const STALE_MS = DAY

// `good`: which way is better (1 up, -1 down, 0 neither). `floor`: the smallest difference from
// normal that counts; `rel` is the same as a share of normal. `title` is an English key. `more`:
// the page shows it only after "Show more".
export const METRICS = [
  { id: 'gm_sleepscore', title: 'Sleep score', good: 1, floor: 8 },
  { id: 'gm_sleep', title: 'Sleep', unit: 'h', good: 1, floor: 0.75, decimals: true },
  { id: 'gm_hrv', title: 'Overnight HRV', unit: 'ms', good: 1, rel: 0.1 },
  { id: 'gm_rhr', title: 'Resting heart rate', unit: 'bpm', good: -1, floor: 3 },
  { id: 'gm_bb', title: 'Body Battery', good: 1, floor: 10 },
  { id: 'gm_stress', title: 'Stress', good: -1, floor: 8, wholeDay: true },
  { id: 'gm_steps', title: 'Steps', good: 0, wholeDay: true },
  { id: 'gm_vo2', title: 'VO2 max', good: 0, decimals: true },
  { id: 'gm_ready', title: 'Training readiness', good: 1, floor: 15 },
  { id: 'gm_resp', title: 'Breathing rate', good: -1, floor: 2, decimals: true, more: true },
  { id: 'gm_spo2', title: 'Blood oxygen', unit: '%', good: 1, floor: 3, more: true },
  { id: 'gm_deep', title: 'Deep sleep', unit: 'h', good: 1, floor: 0.5, decimals: true, more: true },
  { id: 'gm_rem', title: 'REM sleep', unit: 'h', good: 1, floor: 0.5, decimals: true, more: true },
  { id: 'gm_kcal', title: 'Calories', unit: 'kcal', good: 0, wholeDay: true, more: true },
  { id: 'gm_kcalact', title: 'Active calories', unit: 'kcal', good: 0, wholeDay: true, more: true },
  { id: 'gm_int', title: 'Intensity minutes', good: 0, wholeDay: true, more: true },
  { id: 'gm_floors', title: 'Floors', good: 0, wholeDay: true, more: true },
  { id: 'gm_fitage', title: 'Fitness age', good: 0, decimals: true, more: true },
]
const METRIC = Object.fromEntries(METRICS.map(m => [m.id, m]))

const noon = iso => new Date(iso + 'T12:00:00').getTime()
const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / DAY)
const mean = xs => xs.reduce((n, x) => n + x, 0) / xs.length

/** Every reading of one Garmin number, oldest first: [{ t, d, y }]. */
export function metricSeries(S, id) {
  return (S?.measurements || [])
    .map(e => ({ d: e?.d, y: measurementValue(e, 'other:' + id) }))
    .filter(p => p.d && p.y != null)
    .map(p => ({ t: noon(p.d), ...p }))
    .sort((a, b) => a.t - b.t)
}

/**
 * The latest reading of one number and how it sits: { id, value, d, usual, off }, or null with no
 * reading. `usual` is null until there are BASE_MIN earlier days; `off` is only ever true with it.
 */
export function metricStatus(S, id, today) {
  const m = METRIC[id]
  const all = metricSeries(S, id).filter(p => (m.wholeDay ? p.d < today : p.d <= today))
  const last = all.at(-1)
  if (!last) return null
  const base = all.slice(0, -1).filter(p => daysBetween(p.d, last.d) <= BASE_DAYS).map(p => p.y)
  if (base.length < BASE_MIN) return { id, value: last.y, d: last.d, usual: null, off: false }
  const usual = mean(base)
  const swing = Math.sqrt(mean(base.map(y => (y - usual) ** 2)))
  const limit = Math.max(swing, m.floor ?? usual * (m.rel || 0))
  const off = m.good !== 0 && (usual - last.y) * m.good > limit
  return { id, value: last.y, d: last.d, usual, off }
}

/**
 * The day in one word, from last night's numbers and yesterday's stress:
 *   'none'      nothing from Garmin for today
 *   'learning'  fewer than two of today's numbers have a normal to compare with
 *   'good' | 'mixed' | 'easy'   none, one, or two and more of them are off
 * `off` lists the metric ids that are.
 */
export function readiness(S, today) {
  const read = id => { const r = metricStatus(S, id, today); return r?.d === today ? r : null }
  const score = read('gm_sleepscore')
  const stress = metricStatus(S, 'gm_stress', today)
  const body = [score?.usual != null ? score : read('gm_sleep') || score, read('gm_hrv'), read('gm_rhr'), read('gm_bb')].filter(Boolean)
  if (!body.length) return { level: 'none', off: [] }
  const signals = stress && daysBetween(stress.d, today) === 1 ? [...body, stress] : body
  const judged = signals.filter(r => r.usual != null)
  if (judged.length < 2) return { level: 'learning', off: [] }
  const off = judged.filter(r => r.off).map(r => r.id)
  return { level: off.length > 1 ? 'easy' : off.length ? 'mixed' : 'good', off }
}

/**
 * When Garmin numbers last came in (ms), or null when there never were any. garmin-sync stamps the
 * day it changes, so while it runs this follows the watch.
 */
export function lastGarminAt(S) {
  let at = S?.garmin?.at || null
  for (const e of S?.measurements || []) {
    if (e?.t > (at || 0) && METRICS.some(m => measurementValue(e, 'other:' + m.id) != null)) at = e.t
  }
  return at
}

const isCardioSession = w => (w.entries || []).length > 0 &&
  w.entries.every(e => e.id !== 'gmstrength' && modeOf({ id: e.id, ...(e.sets || [])[0] }) === 'cardio')

/**
 * Training in blocks of seven days ending today, oldest first:
 * [{ d (the block's last day), n, strength, cardio }], the last two in minutes.
 */
export function trainingWeeks(workouts, today, weeks = 12) {
  const out = Array.from({ length: weeks }, (_, i) => {
    const x = new Date(noon(today)); x.setDate(x.getDate() - (weeks - 1 - i) * 7)
    return { t: x.getTime(), n: 0, strength: 0, cardio: 0 }
  })
  for (const w of workouts || []) {
    const d = workoutDay(w)
    const ago = d ? daysBetween(d, today) : -1
    if (!(ago >= 0) || ago >= weeks * 7) continue
    const b = out[weeks - 1 - Math.floor(ago / 7)]
    b.n++
    b[isCardioSession(w) ? 'cardio' : 'strength'] += workoutDuration(w) / 60000
  }
  return out
}

/** A usual week: the average of the four blocks before the current one that lie after the first workout. */
export function usualWeek(weeks) {
  const first = weeks.findIndex(b => b.n > 0)
  const before = first < 0 ? [] : weeks.slice(Math.max(first, weeks.length - 5), -1)
  if (!before.length) return null
  return { n: mean(before.map(b => b.n)), strength: mean(before.map(b => b.strength)), cardio: mean(before.map(b => b.cardio)) }
}

const RUNS = new Set(['0685', '2197'])   // Run, Run on treadmill: what garmin-sync logs a run as

/** The last `days` days, oldest first: [{ d, n, min, km }], `km` the distance run (minutes × speed). */
export function activityDays(workouts, today, days = 28) {
  const out = Array.from({ length: days }, (_, i) => {
    const x = new Date(noon(today)); x.setDate(x.getDate() - (days - 1 - i))
    return { d: isoOf(x), n: 0, min: 0, km: 0 }
  })
  for (const w of workouts || []) {
    const d = workoutDay(w)
    const ago = d ? daysBetween(d, today) : -1
    if (!(ago >= 0) || ago >= days) continue
    const b = out[days - 1 - ago]
    b.n++
    b.min += workoutDuration(w) / 60000
    for (const e of w.entries || []) if (RUNS.has(e.id)) for (const s of e.sets || []) if (s.done) b.km += (Number(s.min) || 0) * (Number(s.speed) || 0) / 60
  }
  return out
}

/**
 * The day's goals from the watch: [{ id, value, goal, hit }]. Intensity minutes count over the
 * calendar week, the others over the day; `hit` is on how many of the last seven days a daily goal
 * was reached (null for the week's). Only what the watch gave a goal for. [] when the detail is not today's.
 */
export function goalsOf(S, today) {
  const g = S?.garmin
  if (g?.d !== today) return []
  const from = isoOf(startOfWeek(today, weekStartOf(S)))
  const week = metricSeries(S, 'gm_int').filter(p => p.d >= from && p.d <= today).reduce((n, p) => n + p.y, 0)
  const hits = (id, goal) => metricSeries(S, id).filter(p => p.y >= goal && p.d <= today && daysBetween(p.d, today) < 7).length
  return [
    { id: 'gm_steps', value: g.today?.steps || 0, goal: g.goals?.steps },
    { id: 'gm_floors', value: g.today?.floors || 0, goal: g.goals?.floors },
    { id: 'gm_int', value: week, goal: g.goals?.intensity, week: true },
  ].filter(x => x.goal > 0).map(x => ({ ...x, hit: x.week ? null : hits(x.id, x.goal) }))
}

/** Body mass index from a weight in kg and a height in cm, to one decimal, or null. */
export const bmiOf = (kg, cm) => (kg > 0 && cm > 0 ? Math.round(kg / (cm / 100) ** 2 * 10) / 10 : null)
