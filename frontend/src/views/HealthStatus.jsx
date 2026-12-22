import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { fmtAgo, fmtDaysAgo, fmtDur, fmtNum, todayISO } from '../lib/format.js'
import { KMH_PER_MPH, speedUnitOf } from '../lib/speed.js'
import { lastBW } from '../lib/history.js'
import { weighInAt } from '../lib/bodyweight.js'
import { METRICS, STALE_MS, activityDays, bmiOf, goalsOf, lastGarminAt, metricSeries, metricStatus, trainingWeeks, usualWeek } from '../lib/health-status.js'
import { MUSCLES, MUSCLE_NAME } from '../lib/muscles.js'
import { fatigueOf, LB_TO_KG } from '../lib/recovery.js'
import { FATIGUE_LEVELS, fatigueRecoveryMs, fmtRecoveryIn } from '../lib/recovery-view.js'
import BodyMap from '../components/BodyMap.jsx'
import { DayBars, DayCurve, SleepStages } from '../components/HealthCharts.jsx'
import { StackBar } from '../components/StatBars.jsx'
import Icon from '../components/Icon.jsx'
import LineChart from '../components/LineChart.jsx'
import { VerdictHead } from '../components/HealthVerdict.jsx'
import { Button, Segmented } from '../components/ui.jsx'

const DAY = 86400000
const whole = n => fmtNum(Math.round(n))
// An average keeps a decimal only where the reading itself has one.
const usualText = (m, n) => (m.decimals ? fmtNum(Math.round(n * 10) / 10) : whole(n))
const QUALITY = { EXCELLENT: 'Excellent', GOOD: 'Good', FAIR: 'Fair', POOR: 'Poor' }
const TITLE = Object.fromEntries(METRICS.map(m => [m.id, m.title]))
const figureRow = (label, value) => <div className="row between small"><span className="dim">{label}</span><span>{value}</span></div>

// The latest day in detail (S.garmin). Every card stands on its own: the watch may leave any out.
function SleepCard({ g }) {
  if (!g.sleep) return null
  const s = g.sleep
  const total = (s.deep || 0) + (s.light || 0) + (s.rem || 0)
  return <div className="card" data-health-sleep>
    <div className="row between"><h2>{t('Sleep')}</h2><span className="dim">{[total > 0 && fmtDur(total * 60000), QUALITY[s.quality] && t(QUALITY[s.quality])].filter(Boolean).join(' · ')}</span></div>
    <SleepStages sleep={s} />
  </div>
}

function DayCard({ g }) {
  const b = g.bb || {}, s = g.stress || {}
  const stages = [['rest', 'Resting', 'var(--blue)'], ['low', 'Low', 'var(--yellow)'], ['medium', 'Medium', 'var(--orange)'], ['high', 'High', 'var(--red)']]
  const total = stages.reduce((n, [k]) => n + (s[k] || 0), 0)
  if (b.now == null && !b.curve && !total && !s.curve) return null
  return <div className="card" data-health-day>
    <div className="row between"><h2>Body Battery</h2>{b.now != null && <span className="health-now">{fmtNum(b.now)}</span>}</div>
    <DayCurve battery={b.curve} stress={s.curve} />
    <div className="health-list">
      {b.charged != null && figureRow(t('Charged'), '+' + fmtNum(b.charged))}
      {b.drained != null && figureRow(t('Drained'), '−' + fmtNum(b.drained))}
      {s.avg != null && figureRow(t('Stress'), fmtNum(s.avg))}
      {g.hr && figureRow(t('Heart rate'), `${fmtNum(g.hr.now)} bpm · ${fmtAgo(g.hr.at * 60000)}`)}
    </div>
    {total > 0 && <StackBar ariaLabel={t('Stress')} fmtValue={p => fmtDur(p.n * 60000)}
      parts={stages.map(([key, title, color]) => ({ key, label: t(title), n: s[key] || 0, share: (s[key] || 0) / total, color }))} />}
  </div>
}

function GoalsCard({ S, g, today }) {
  const goals = goalsOf(S, today)
  const kcal = g.today?.kcal
  if (!goals.length && !kcal) return null
  return <div className="card" data-health-goals>
    <h2>{t('Today')}</h2>
    {goals.map(x => <div key={x.id} className="health-goal">
      <div className="pbar-t small"><span>{t(TITLE[x.id])}{x.week && ' · ' + t('This week')}</span><span className="pbar-n">{t('{0} of {1}', fmtNum(x.value), fmtNum(x.goal))}</span></div>
      <span className="pbar"><i style={{ '--p': Math.min(1, x.value / x.goal) }} /></span>
      {x.hit != null && <div className="health-s">{t('Goal reached on {0} of the last 7 days', fmtNum(x.hit))}</div>}
    </div>)}
    {kcal > 0 && <>{figureRow(t('Calories'), fmtNum(kcal) + ' kcal')}
      {g.today.active != null && g.today.resting != null && <div className="health-s">{t('Active {0}, resting {1}', fmtNum(g.today.active), fmtNum(g.today.resting))}</div>}</>}
  </div>
}

function SyncLine({ at, now }) {
  if (at == null) return <div className="muted small">{t('No Garmin numbers have come in yet. The Garmin sync has to run on your server.')}</div>
  const stale = now - at > STALE_MS
  return <div className={'small row health-sync' + (stale ? ' stale' : ' dim')}>
    {stale && <Icon name="warning" />}
    <span>{t('Last numbers from Garmin: {0}', fmtAgo(at, now))}
      {stale && <> · {t('Sync the watch with Garmin Connect, or check that the Garmin sync runs on your server.')}</>}</span>
  </div>
}

function MetricTile({ m, r, today, on, onClick }) {
  return <button type="button" className={'tile tappable health-tile' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick} data-metric={m.id}>
    <span className="l">{t(m.title)}</span>
    <span className="v">{fmtNum(r.value)}{m.unit && <span className="health-u"> {t(m.unit)}</span>}</span>
    <span className={'health-s' + (r.off ? ' off' : '')}>{r.off && <Icon name="warning" />}
      {r.usual != null && t('Usually {0}', usualText(m, r.usual))}{r.note}
      {r.d !== today && <span>{(r.usual != null || r.note) && ' · '}{fmtDaysAgo(r.d, today)}</span>}</span>
  </button>
}

export default function HealthStatus() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const today = todayISO()
  const now = Date.now()
  const [picked, setPicked] = useState(null)
  const [range, setRange] = useState(30)
  const [more, setMore] = useState(false)

  const bw = lastBW(S)
  const tiles = useMemo(() => METRICS.map(m => ({ m, r: metricStatus(S, m.id, today) })).filter(x => x.r), [S.measurements, today]) // eslint-disable-line react-hooks/exhaustive-deps
  // A day's curves are news only that day; yesterday's under the heading "Today" would mislead.
  const g = S.garmin?.d === today ? S.garmin : null
  const bmi = bw && bmiOf(S.unit === 'lb' ? bw.w * LB_TO_KG : bw.w, S.garmin?.height)
  const weightTile = bw && { m: { id: 'weight', title: 'Body weight', unit: S.unit }, r: { value: bw.w, d: bw.d, usual: null, off: false,
    note: [S.targetW > 0 && t('Goal {0}', fmtNum(S.targetW)), bmi && t('BMI {0}', fmtNum(bmi))].filter(Boolean).join(' · ') } }
  const main = tiles.filter(x => !x.m.more), extra = tiles.filter(x => x.m.more)
  const all = [...main, ...(weightTile ? [weightTile] : []), ...(more ? extra : [])]
  const sel = all.find(x => x.m.id === picked) || all[0]
  const points = useMemo(() => {
    if (!sel) return []
    const series = sel.m.id === 'weight' ? S.bodyweight.map(b => ({ t: weighInAt(b), d: b.d, y: b.w })) : metricSeries(S, sel.m.id)
    return series.filter(p => p.t > Date.now() - range * DAY)
  }, [S.measurements, S.bodyweight, sel?.m.id, range]) // eslint-disable-line react-hooks/exhaustive-deps

  const days = useMemo(() => activityDays(S.workouts, today), [S.workouts, today])
  const mph = speedUnitOf(S) === 'mph'
  const distance = d => (mph ? d.km / KMH_PER_MPH : d.km)
  const ran = days.slice(-7).reduce((n, d) => n + distance(d), 0)

  const weeks = useMemo(() => trainingWeeks(S.workouts, today), [S.workouts, today])
  const week = weeks.at(-1)
  const usual = usualWeek(weeks)
  const first = weeks.findIndex(b => b.n > 0)
  const load = weeks.slice(Math.max(0, first)).map(b => ({ t: b.t, y: Math.round(b.strength + b.cardio) }))
  const figure = (title, key) => <div className="tile"><div className="l">{title}</div><div className="v">{whole(week[key])}{key !== 'n' && <span className="health-u"> {t('min')}</span>}</div>
    {usual && <div className="health-s">{t('Usually {0}', whole(usual[key]))}</div>}</div>

  const fatigue = useMemo(() => fatigueOf(S.workouts, now, {
    bodyweightKg: bw?.w > 0 ? (S.unit === 'lb' ? bw.w * LB_TO_KG : bw.w) : undefined, unit: S.unit,
  }), [S.workouts, S.bodyweight, S.unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const tired = MUSCLES.map(slug => ({ slug, ms: fatigueRecoveryMs(fatigue[slug], slug).toReadyMs }))
    .filter(x => x.ms != null).sort((a, b) => b.ms - a.ms)

  return <div className="narrow">
    <div className="hdr">
      <button className="iconbtn" data-back="/stats" onClick={() => nav('/stats')} aria-label={t('Stats')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginInlineStart: 12 }}><h1>{t('Health')}</h1><div className="sub">{t('Garmin and your training in one place')}</div></div>
    </div>

    <div className="card" data-health-verdict>
      <VerdictHead S={S} eyebrow={t('Today')} />
      <SyncLine at={lastGarminAt(S)} now={now} />
    </div>

    {g && <><SleepCard g={g} /><DayCard g={g} /><GoalsCard S={S} g={g} today={today} /></>}

    {sel && <>
      <div className="tiles health-tiles">{all.map(({ m, r }) => <MetricTile key={m.id} m={m} r={r} today={today} on={m.id === sel.m.id} onClick={() => setPicked(m.id)} />)}</div>
      {extra.length > 0 && <Button size="sm" className="health-more" onClick={() => setMore(!more)} data-health-more>{t(more ? 'Show less' : 'Show more')}</Button>}
      <div className="card" data-health-trend>
        <h2>{t(sel.m.title)}</h2>
        <Segmented className="seg-range" value={range} onChange={setRange}
          options={[{ value: 30, label: '30d' }, { value: 90, label: '90d' }, { value: 365, label: '1Y' }]} />
        <div className="chart"><LineChart points={points} h={160} unit={sel.m.unit ? t(sel.m.unit) : ''} color="var(--teal)" /></div>
      </div>
    </>}

    <h4 className="sec">{t('Training')} · {t('Last 7 days')}</h4>
    <div className="kpis" data-health-training>
      {figure(t('Workouts'), 'n')}{figure(t('Strength'), 'strength')}{figure(t('Cardio'), 'cardio')}
    </div>
    {days.some(d => d.min > 0) && <div className="card" data-health-active>
      <div className="row between"><h2>{t('Workouts')}</h2><span className="dim">{fmtDur((week.strength + week.cardio) * 60000)}</span></div>
      <DayBars days={days} pick={d => d.min} unit={t('min')} />
    </div>}
    {days.some(d => d.km > 0) && <div className="card" data-health-running>
      <div className="row between"><h2>{t('Running')}</h2><span className="dim">{fmtNum(Math.round(ran * 10) / 10)} {mph ? 'mi' : 'km'}</span></div>
      <DayBars days={days} pick={distance} unit={mph ? 'mi' : 'km'} />
    </div>}
    {first >= 0 && <div className="card">
      <h2>{t('Training minutes a week')}</h2>
      <div className="chart"><LineChart points={load} h={140} unit={t('min')} /></div>
    </div>}

    {S.workouts.length > 0 && <div className="card" data-health-muscles>
      <h2>{t('Muscles')}</h2>
      <BodyMap className="hm-fatigue" load={fatigue} thresholds={FATIGUE_LEVELS} body={S.body} />
      {tired.length
        ? <div className="health-muscles">{tired.map(x => <div key={x.slug} className="row between small"><span>{t(MUSCLE_NAME[x.slug])}</span><span className="dim">{t('Ready {0}', fmtRecoveryIn(x.ms))}</span></div>)}</div>
        : <div className="muted small">{t('All muscles are rested.')}</div>}
    </div>}

    <div className="muted small" style={{ margin: '4px 2px 16px' }}>{t('Compared with your own last four weeks. Not medical advice.')}</div>
  </div>
}
