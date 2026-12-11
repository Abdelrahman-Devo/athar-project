/** اتجاه القبلة: الزاوية من الشمال الحقيقي (باتجاه عقارب الساعة) نحو الكعبة المشرفة. */
const KAABA = { lat: 21.4225, lng: 39.8262 }
const rad = (d: number): number => d * Math.PI / 180
const deg = (r: number): number => r * 180 / Math.PI

export function qiblaBearing(lat: number, lng: number): number {
  const dl = rad(KAABA.lng - lng), f1 = rad(lat), f2 = rad(KAABA.lat)
  const y = Math.sin(dl) * Math.cos(f2)
  const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)
  return (deg(Math.atan2(y, x)) + 360) % 360
}

/** المسافة التقريبية إلى الكعبة بالكيلومتر (دائرة عظمى). */
export function kaabaDistanceKm(lat: number, lng: number): number {
  const dl = rad(KAABA.lng - lng), f1 = rad(lat), f2 = rad(KAABA.lat)
  const a = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2
  return Math.round(6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a))))
}

/** فرق الزاوية الأقصر بين اتجاهين، من -180 إلى 180. */
export const angleDiff = (a: number, b: number): number => ((a - b + 540) % 360) - 180
