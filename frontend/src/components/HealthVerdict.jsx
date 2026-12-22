import { useNavigate } from 'react-router-dom'
import CardHead from './CardHead.jsx'
import Icon from './Icon.jsx'
import { t } from '../lib/i18n.js'
import { todayISO } from '../lib/format.js'
import { METRICS, readiness } from '../lib/health-status.js'

// What the day's Garmin numbers say, in words (lib/health-status.js readiness). Shared by the
// Health page and its card on Home.
const TINT = { good: 'var(--green)', mixed: 'var(--orange)', easy: 'var(--red)', learning: 'var(--blue)', none: 'var(--grey)' }

function verdictText({ level, off }) {
  const names = off.map(id => t(METRICS.find(m => m.id === id).title)).join(', ')
  if (level === 'good') return [t('Good to go'), t('Your numbers are within your normal or better.')]
  if (level === 'mixed') return [t('Train as planned, but listen to your body'), t('Off your normal: {0}', names)]
  if (level === 'easy') return [t('Take it easier today'), t('Off your normal: {0}', names)]
  if (level === 'learning') return [t('Getting to know your normal'), t('This takes about a week of Garmin numbers.')]
  return [t('No Garmin numbers for today yet'), t('They come in after the watch has synced.')]
}

export function VerdictHead({ S, ...rest }) {
  const r = readiness(S, todayISO())
  const [title, sub] = verdictText(r)
  return <CardHead icon="heart" tint={TINT[r.level]} title={title} sub={sub} {...rest} />
}

export function HealthHomeCard({ S }) {
  const nav = useNavigate()
  if (readiness(S, todayISO()).level === 'none') return null
  return <div className="card tap-host" data-health-home>
    <VerdictHead S={S} eyebrow={t('Health')} open={{ onClick: () => nav('/health') }} action={<Icon name="chevronRight" className="chev" />} />
  </div>
}
