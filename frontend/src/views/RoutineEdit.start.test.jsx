// @vitest-environment happy-dom
// Opening a routine from Plan shows its exercises and targets without starting a session. The
// Start button at the end of the list is the one step from looking at it to doing it.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/api.js', () => ({ api: vi.fn(() => Promise.resolve({})) }))
vi.mock('../sheets.jsx', () => ({ exConfigSheet: vi.fn(), exercisePicker: vi.fn(), glyphPicker: vi.fn(), confirmSheet: vi.fn(), printPlanSheet: vi.fn(), startFlow: vi.fn() }))
vi.mock('../components/Media.jsx', () => ({ Thumb: () => null }))
vi.mock('../components/BodyMap.jsx', () => ({ default: () => null }))

import RoutineEdit from './RoutineEdit.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { startFlow } from '../sheets.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let root, host

function Where() { return <div data-testid="where">workout</div> }
function mount(ex, active = null) {
  const S = JSON.parse(JSON.stringify(DEF))
  S.routines = [{ id: 'r1', name: 'Push day', emoji: 'dumbbell', ex }]
  S.active = active
  useStore.setState({ S, user: { id: 'u1', name: 'Ana' } })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<MemoryRouter initialEntries={['/plan/r/r1']}><Routes>
    <Route path="/plan/r/:id" element={<RoutineEdit />} />
    <Route path="/workout" element={<Where />} />
  </Routes></MemoryRouter>))
}
const startButton = () => host.querySelector('.re-start button')

beforeEach(() => { vi.clearAllMocks() })
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe('RoutineEdit: view a routine, then start it', () => {
  it('opens without starting a session and offers Start named after the routine', () => {
    mount([{ id: '0025', sets: 3, mode: 'reps', reps: 5, weight: 80 }])
    expect(useStore.getState().S.active).toBe(null)
    expect(startFlow).not.toHaveBeenCalled()
    expect(startButton().textContent.trim()).toBe('Start Push day')
    act(() => startButton().click())
    expect(startFlow).toHaveBeenCalledWith(['r1'])
  })

  it('goes back to the running session instead of starting a second one', () => {
    mount([{ id: '0025', sets: 3, mode: 'reps', reps: 5, weight: 80 }], { id: 'w1', entries: [] })
    expect(startButton().textContent.trim()).toBe('Continue workout')
    act(() => startButton().click())
    expect(startFlow).not.toHaveBeenCalled()
    expect(host.querySelector('[data-testid="where"]')).toBeTruthy()
  })

  it('has nothing to start for an empty routine', () => {
    mount([])
    expect(startButton()).toBe(null)
  })
})
