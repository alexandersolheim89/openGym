// The small charts of the Health page: last night's sleep stages, the day's Body Battery over its
// stress, and a week of days as bars with four weeks of dots. Times are minutes since 1970, as
// garmin-sync writes them (S.garmin). Pure presentation; time runs left to right in every language.
import { dateLocale, t } from '../lib/i18n.js'
import { fmtDate, fmtDur, fmtNum } from '../lib/format.js'
import { ChartLegend, StackBar } from './StatBars.jsx'

const W = 340
export const clock = min => new Date(min * 60000).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })

// Garmin's stage numbers: 0 deep, 1 light, 2 REM, 3 awake. Drawn with awake on top, deep at the bottom.
const STAGES = [
  { key: 'awake', n: 3, title: 'Awake', color: 'var(--orange)' },
  { key: 'rem', n: 2, title: 'REM sleep', color: 'var(--purple)' },
  { key: 'light', n: 1, title: 'Light sleep', color: 'var(--teal)' },
  { key: 'deep', n: 0, title: 'Deep sleep', color: 'var(--blue)' },
]

export function SleepStages({ sleep }) {
  const levels = sleep.levels || []
  const from = levels[0]?.[0], to = levels.at(-1)?.[1]
  const total = STAGES.reduce((n, s) => n + (sleep[s.key] || 0), 0)
  if (!total) return null
  const x = m => (m - from) / (to - from) * W
  return <>
    {levels.length > 1 && <div dir="ltr">
      <svg className="health-svg" viewBox={`0 0 ${W} 72`} height="72" preserveAspectRatio="none" aria-hidden="true">
        {levels.map(([a, b, n]) => { const row = STAGES.findIndex(s => s.n === n)
          return <rect key={a} x={x(a)} width={Math.max(1, x(b) - x(a))} y={row * 18 + 1} height="16" rx="2" fill={STAGES[row].color} /> })}
      </svg>
      <div className="health-ax"><span>{clock(sleep.start || from)}</span><span>{clock(sleep.end || to)}</span></div>
    </div>}
    <StackBar ariaLabel={t('Sleep')} fmtValue={p => fmtDur(p.n * 60000)}
      parts={STAGES.map(s => ({ key: s.key, label: t(s.title), n: sleep[s.key] || 0, share: (sleep[s.key] || 0) / total, color: s.color }))} />
  </>
}

/** Body Battery as a line over the day's stress as bars, both 0 to 100. */
export function DayCurve({ battery = [], stress = [] }) {
  const all = [...battery, ...stress].map(p => p[0])
  if (all.length < 2) return null
  const from = Math.min(...all), to = Math.max(...all) + 10
  const x = m => (m - from) / (to - from) * W
  const y = v => 100 - v
  return <div dir="ltr">
    <svg className="health-svg" viewBox={`0 0 ${W} 100`} height="120" preserveAspectRatio="none" aria-hidden="true">
      {stress.map(([m, v]) => <rect key={m} x={x(m)} width={Math.max(.6, x(m + 10) - x(m) - .5)} y={y(v)} height={v} fill="var(--orange)" opacity=".55" />)}
      {battery.length > 1 && <polyline points={battery.map(([m, v]) => `${x(m + 5).toFixed(1)},${y(v)}`).join(' ')} fill="none" stroke="var(--blue)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
    </svg>
    <div className="health-ax"><span>{clock(from)}</span><span>{clock(to)}</span></div>
    <ChartLegend items={[battery.length > 1 && { key: 'bb', mark: 'fill', color: 'var(--blue)', label: 'Body Battery' }, stress.length > 0 && { key: 'st', mark: 'fill', color: 'var(--orange)', label: t('Stress') }].filter(Boolean)} />
  </div>
}

/** One activity over time: `days` (lib/health-status.js activityDays), the amount of each in `pick`. */
export function DayBars({ days, pick, unit }) {
  const week = days.slice(-7)
  const max = Math.max(...week.map(pick), 1)
  const active = days.filter(d => pick(d) > 0).length
  return <>
    <div className="health-bars" role="img" aria-label={week.map(d => `${fmtDate(d.d)}: ${fmtNum(Math.round(pick(d) * 10) / 10)} ${unit}`).join(', ')}>
      {week.map(d => <div key={d.d}><i style={{ height: pick(d) > 0 ? Math.max(6, pick(d) / max * 100) + '%' : '2px' }} className={pick(d) > 0 ? 'on' : ''} />
        <span>{new Date(d.d + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'narrow' })}</span></div>)}
    </div>
    <div className="row between small dim"><span>{t('Last 4 weeks')}</span><span>{t('Active days')}: {fmtNum(active)}</span></div>
    <div className="health-dots" aria-hidden="true">{days.map(d => <i key={d.d} className={pick(d) > 0 ? 'on' : ''} />)}</div>
  </>
}
