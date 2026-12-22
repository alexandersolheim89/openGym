import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { fmtAgo, fmtDaysAgo, fmtNum, todayISO } from '../lib/format.js'
import { lastBW } from '../lib/history.js'
import { weighInAt } from '../lib/bodyweight.js'
import { METRICS, STALE_MS, lastGarminAt, metricSeries, metricStatus, trainingWeeks, usualWeek } from '../lib/health-status.js'
import { MUSCLES, MUSCLE_NAME } from '../lib/muscles.js'
import { fatigueOf, LB_TO_KG } from '../lib/recovery.js'
import { FATIGUE_LEVELS, fatigueRecoveryMs, fmtRecoveryIn } from '../lib/recovery-view.js'
import BodyMap from '../components/BodyMap.jsx'
import Icon from '../components/Icon.jsx'
import LineChart from '../components/LineChart.jsx'
import { VerdictHead } from '../components/HealthVerdict.jsx'
import { Segmented } from '../components/ui.jsx'

const DAY = 86400000
const whole = n => fmtNum(Math.round(n))
// Hours and VO2 max keep their decimal; an average of the others is a whole number.
const usualText = (id, n) => (id === 'gm_sleep' || id === 'gm_vo2' ? fmtNum(n) : whole(n))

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
      {r.usual != null && t('Usually {0}', usualText(m.id, r.usual))}
      {r.d !== today && <span>{r.usual != null && ' · '}{fmtDaysAgo(r.d, today)}</span>}</span>
  </button>
}

export default function HealthStatus() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const today = todayISO()
  const now = Date.now()
  const [picked, setPicked] = useState(null)
  const [range, setRange] = useState(30)

  const bw = lastBW(S)
  const tiles = useMemo(() => METRICS.map(m => ({ m, r: metricStatus(S, m.id, today) })).filter(x => x.r), [S.measurements, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const weightTile = bw && { m: { id: 'weight', title: 'Body weight', unit: S.unit }, r: { value: bw.w, d: bw.d, usual: null, off: false } }
  const all = weightTile ? [...tiles, weightTile] : tiles
  const sel = all.find(x => x.m.id === picked) || all[0]
  const points = useMemo(() => {
    if (!sel) return []
    const series = sel.m.id === 'weight' ? S.bodyweight.map(b => ({ t: weighInAt(b), d: b.d, y: b.w })) : metricSeries(S, sel.m.id)
    return series.filter(p => p.t > Date.now() - range * DAY)
  }, [S.measurements, S.bodyweight, sel?.m.id, range]) // eslint-disable-line react-hooks/exhaustive-deps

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

    {sel && <>
      <div className="tiles health-tiles">{all.map(({ m, r }) => <MetricTile key={m.id} m={m} r={r} today={today} on={m.id === sel.m.id} onClick={() => setPicked(m.id)} />)}</div>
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
