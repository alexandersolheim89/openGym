// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/api.js', async importOriginal => ({ ...(await importOriginal()), api: vi.fn(() => Promise.reject(new Error('offline'))), beacon: vi.fn() }))

import { DEF, useStore } from '../store/useStore.js'
import { HealthHomeCard } from '../components/HealthVerdict.jsx'
import HealthStatus from './HealthStatus.jsx'

const NOW = new Date(2026, 11, 22, 18)
const NORMAL = { gm_sleepscore: 80, gm_hrv: 60, gm_rhr: 50, gm_bb: 80, gm_steps: 9000 }
const iso = n => { const x = new Date(NOW); x.setDate(x.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
const entry = (n, vals) => ({ d: iso(n), t: +NOW - n * 86400000 - 60000 * 20, other: Object.entries(vals).map(([id, value]) => ({ id, name: id, value, unit: 'none' })) })
const days = (from, n) => Array.from({ length: n }, (_, i) => entry(from + n - 1 - i, NORMAL))

let root, host
function render(state, el = <HealthStatus />) {
  useStore.setState({ S: { ...structuredClone(DEF), unit: 'kg', ...state }, user: null })
  host = document.createElement('div'); document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<MemoryRouter>{el}</MemoryRouter>))
}
beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW) })
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; vi.useRealTimers() })
const verdict = () => host.querySelector('[data-health-verdict]').textContent

describe('Health page', () => {
  it('without any Garmin number says the sync has to run', () => {
    render({})
    expect(verdict()).toContain('No Garmin numbers have come in yet')
    expect(host.querySelector('.health-tiles')).toBeNull()
  })

  it('names what is off today and marks its tile', () => {
    render({ measurements: [...days(1, 10), entry(0, { ...NORMAL, gm_hrv: 40, gm_rhr: 60 })] })
    expect(verdict()).toContain('Take it easier today')
    expect(verdict()).toContain('Overnight HRV, Resting heart rate')
    expect(verdict()).toContain('20 minutes ago')
    expect(host.querySelector('.health-sync.stale')).toBeNull()
    expect(host.querySelector('[data-metric=gm_rhr]').textContent).toContain('Usually 50')
    expect(host.querySelectorAll('.health-s.off')).toHaveLength(2)
  })

  it('warns when nothing has come in for more than a day', () => {
    render({ measurements: days(3, 10) })
    expect(verdict()).toContain('No Garmin numbers for today yet')
    expect(host.querySelector('.health-sync.stale').textContent).toContain('3 days ago')
  })

  it('a tile picks the chart', () => {
    render({ measurements: [...days(1, 10), entry(0, NORMAL)], bodyweight: [{ d: iso(1), w: 82, t: 1 }] })
    act(() => host.querySelector('[data-metric=weight]').click())
    expect(host.querySelector('[data-health-trend] h2').textContent).toBe('Body weight')
    expect(host.querySelector('[data-metric=weight]').getAttribute('aria-pressed')).toBe('true')
  })
})

describe('the day in detail', () => {
  const min = h => Math.round(+new Date(2026, 11, 22, h) / 60000)
  const garmin = { at: +NOW, d: iso(0), height: 180, goals: { steps: 10000, intensity: 150 }, today: { steps: 5000, kcal: 2400, active: 500, resting: 1900 },
    bb: { now: 44, charged: 60, drained: 38, curve: [[min(7), 90], [min(12), 60]] }, stress: { avg: 31, rest: 300, low: 120, medium: 60, high: 10, curve: [[min(7), 20]] },
    sleep: { start: min(0), end: min(7), quality: 'GOOD', deep: 90, light: 240, rem: 80, awake: 10, levels: [[min(0), min(3), 1], [min(3), min(7), 0]] }, hr: { now: 62, at: min(17) } }
  const run = { id: 'r', d: iso(1), start: 1000, end: 1000 + 30 * 60000, entries: [{ id: '0685', sets: [{ min: 30, speed: 10, done: true }] }] }

  it('shows sleep, Body Battery, goals, and the runs of the week', () => {
    render({ garmin, measurements: [...days(1, 10), entry(0, { ...NORMAL, gm_deep: 1.5 })], workouts: [run], bodyweight: [{ d: iso(1), w: 81, t: 1 }], targetW: 78 })
    expect(host.querySelector('[data-health-sleep]').textContent).toContain('6h 50m · Good')
    expect(host.querySelector('[data-health-day]').textContent).toContain('44')
    expect(host.querySelector('[data-health-goals]').textContent).toContain('Active 500, resting 1,900')
    expect(host.querySelectorAll('.health-goal')).toHaveLength(2)
    expect(host.querySelector('[data-health-running]').textContent).toContain('5 km')
    expect(host.querySelector('[data-metric=weight]').textContent).toContain('Goal 78 · BMI 25')
    expect(host.querySelector('[data-metric=gm_deep]')).toBeNull()
    act(() => host.querySelector('[data-health-more]').click())
    expect(host.querySelector('[data-metric=gm_deep]')).not.toBeNull()
  })
  it('leaves out what the watch does not deliver, and another day', () => {
    render({ garmin: { d: iso(0), hr: { now: 60, at: min(17) } } })
    for (const c of ['sleep', 'day', 'goals', 'running']) expect(host.querySelector(`[data-health-${c}]`)).toBeNull()
    act(() => root.unmount())
    render({ garmin: { ...garmin, d: iso(1) } })
    expect(host.querySelector('[data-health-sleep]')).toBeNull()
  })
})

describe('the card on Home', () => {
  it('shows only on a day with Garmin numbers', () => {
    render({ measurements: days(1, 10) }, <HealthHomeCard S={{ measurements: days(1, 10) }} />)
    expect(host.innerHTML).toBe('')
    act(() => root.unmount())
    const S = { measurements: [...days(1, 10), entry(0, NORMAL)] }
    render(S, <HealthHomeCard S={S} />)
    expect(host.textContent).toContain('Good to go')
  })
})
