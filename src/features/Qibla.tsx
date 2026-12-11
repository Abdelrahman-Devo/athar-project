import { useEffect, useState } from 'react'
import { angleDiff, kaabaDistanceKm, qiblaBearing } from '../core/qibla'
import { usePlace } from './Prayers'

type Heading = number | null
export default function Qibla() {
  const place = usePlace()
  const [heading, setHeading] = useState<Heading>(null)
  const [state, setState] = useState<'idle' | 'on' | 'denied' | 'none'>('idle')
  const bearing = place ? qiblaBearing(place.lat, place.lng) : null

  useEffect(() => {
    if (state !== 'on') return
    const on = (e: DeviceOrientationEvent) => {
      const w = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading
      if (typeof w === 'number') setHeading(w)
      else if (e.absolute && e.alpha != null) setHeading((360 - e.alpha) % 360)
    }
    window.addEventListener('deviceorientationabsolute', on as EventListener, true)
    window.addEventListener('deviceorientation', on, true)
    return () => { window.removeEventListener('deviceorientationabsolute', on as EventListener, true); window.removeEventListener('deviceorientation', on, true) }
  }, [state])

  async function start() {
    const D = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
    if (!D) { setState('none'); return }
    try {
      if (typeof D.requestPermission === 'function' && (await D.requestPermission()) !== 'granted') { setState('denied'); return }
      setState('on')
    } catch { setState('denied') }
  }

  if (!place || bearing === null) return <p className="note">حدّد موقعك أولًا من بطاقة الصلوات في شاشة «اليوم»، ليُحسب اتجاه القبلة.</p>
  const rot = heading === null ? 0 : -heading
  const aligned = heading !== null && Math.abs(angleDiff(bearing, heading)) < 5
  return (
    <>
      <p className="sub">من {place.name}: القبلة على <b>{Math.round(bearing)}°</b> من الشمال باتجاه عقارب الساعة، وتبعد الكعبة نحو {kaabaDistanceKm(place.lat, place.lng).toLocaleString('ar-EG')} كم.</p>
      <div className={`compass ${aligned ? 'ok' : ''}`} role="img" aria-label={`اتجاه القبلة ${Math.round(bearing)} درجة`}>
        <div className="dial" style={{ transform: `rotate(${rot}deg)` }}><i /><span className="north">ش</span></div>
        <div className="needle" style={{ transform: `rotate(${bearing + rot}deg)` }} />
      </div>
      {aligned && <p className="msg-ok" role="status">أنت في اتجاه القبلة.</p>}
      {state === 'idle' && <button className="btn primary block" onClick={() => void start()}>شغّل البوصلة</button>}
      {state === 'on' && heading === null && <p className="muted">حرّك الجهاز قليلًا لتبدأ البوصلة…</p>}
      {state === 'denied' && <p className="msg-err" role="alert">تم رفض إذن حساسات الحركة.</p>}
      {state === 'none' && <p className="muted">جهازك لا يوفّر بوصلة. استخدم الزاوية المكتوبة أعلاه مع بوصلة خارجية.</p>}
      <p className="muted small gap">البوصلة تتأثر بالمعادن والمغناطيس القريب. إن لم تثق بها فعايِر الجهاز بحركة ∞ أو اسأل أهل المكان عن اتجاه القبلة.</p>
    </>
  )
}
