import { describe, it, expect } from 'vitest'
import { nextPrescription, comebackFactor, daysBetweenISO, COMEBACK_DAYS } from './progression.js'
import { EXDB, isAssisted } from './exercises.js'
import { buildSessionEntries } from './session-start.js'

// A plainly loaded barbell-style lift (see progression.test.js for why assisted machines are out).
const LIFT = EXDB.find(e => e.bp !== 'cardio' && !['upper legs', 'lower legs', 'back', 'hips', 'glutes'].includes(e.bp) && !['body weight', 'band', 'resistance band', 'dumbbell'].includes(e.eq) && !isAssisted(e.id)).id

// One clean session of 3 × 5 at `w` on date `d`.
const st = (sessions, extra = {}) => ({
  unit: 'kg',
  ...extra,
  workouts: sessions.map(([d, w, id = LIFT]) => ({
    d,
    entries: [{ id, target: { sets: 3, reps: 5, weight: w }, sets: [5, 5, 5].map(r => ({ w, r, done: true })) }]
  }))
})
const cfg = { id: LIFT, sets: 3, reps: 5, prog: 'linear', inc: 2.5 }

describe('comeback after a break', () => {
  it('reads whole days between two ISO dates', () => {
    expect(daysBetweenISO('2026-11-01', '2026-11-15')).toBe(14)
    expect(daysBetweenISO('2026-10-31', '2026-11-01')).toBe(1)
    expect(daysBetweenISO(undefined, '2026-11-01')).toBe(0)
  })

  it('backs off 10 % from two weeks and 15 % from four', () => {
    expect(comebackFactor(COMEBACK_DAYS - 1)).toBe(null)
    expect(comebackFactor(14)).toBe(0.9)
    expect(comebackFactor(27)).toBe(0.9)
    expect(comebackFactor(28)).toBe(0.85)
    expect(comebackFactor(90)).toBe(0.85)
  })

  it('keeps the normal raise when the last session was recent', () => {
    const p = nextPrescription(st([['2026-11-20', 100]]), cfg, null, { today: '2026-11-28' })
    expect(p).toMatchObject({ kind: 'up', weight: 102.5 })
  })

  it('opens at 90 % after two to three weeks away, instead of the raise', () => {
    const p = nextPrescription(st([['2026-11-07', 100]]), cfg, null, { today: '2026-11-28' })
    expect(p).toMatchObject({ kind: 'comeback', weight: 90, reps: 5 })
    expect(p.why[1]).toBe(21)
  })

  it('opens at 85 % after a month or more, on the plate grid', () => {
    const p = nextPrescription(st([['2026-10-01', 60]]), cfg, null, { today: '2026-11-28' })
    expect(p.kind).toBe('comeback')
    expect(p.weight).toBe(50) // 60 × 0.85 = 51 → nearest 2.5 kg step
  })

  it('measures the break from the last session in any routine', () => {
    const S = st([['2026-10-01', 100], ['2026-11-25', 100]])
    S.workouts[0].routineId = 'A'
    S.workouts[1].routineId = 'B'
    const p = nextPrescription(S, cfg, { id: 'A' }, { today: '2026-11-28' })
    expect(p.kind).not.toBe('comeback')
  })

  it('aims at the bottom of the range on double progression', () => {
    const d = { id: LIFT, sets: 3, reps: 12, repsMin: 8, prog: 'double', inc: 2.5 }
    const p = nextPrescription(st([['2026-10-20', 40]]), d, null, { today: '2026-11-28' })
    expect(p).toMatchObject({ kind: 'comeback', weight: 35, reps: 8 })
  })

  it('changes nothing without a date to compare with', () => {
    const p = nextPrescription(st([['2025-01-01', 100]]), cfg, null)
    expect(p.kind).toBe('up')
  })

  it('starts a session lighter only with the setting on', () => {
    const routine = { id: 'A', ex: [cfg] }
    const base = st([['2026-10-01', 100]], { routines: [routine], active: { d: '2026-11-28' } })
    base.workouts[0].routineId = 'A'
    const weightOf = S => buildSessionEntries(S, routine)[0].target.weight
    expect(weightOf(base)).toBe(102.5)
    expect(weightOf({ ...base, easeBack: true })).toBe(85)
  })
})
