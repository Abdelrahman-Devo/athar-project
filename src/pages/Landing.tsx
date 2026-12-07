import { asset } from '../lib/assets'
import { Link } from 'react-router-dom'

const features = [
  ['عادات تناسبك', 'اختر العادات والأيام والتكرار الذي يناسب ظروفك، بلا إلزام.'],
  ['سجل الأثر', 'دوّن إنجازاتك وتأملاتك في سجل خاص بك وحدك.'],
  ['تقدم هادئ', 'استمرارية بلا منافسة ولا ضغط، واحتفاء بالخطوات الصغيرة.']
]
const steps = ['أنشئ حسابك', 'اختر هدفًا واحدًا تبدأ به', 'أضف عادة صغيرة وسجّل إنجازها', 'راجع أثرك أسبوعيًا وعدّل خطتك']

export default function Landing() {
  return (
    <div className="max-w-3xl mx-auto px-5 py-10">
      <header className="text-center">
        <img src={asset('logo.svg')} alt="شعار أثر" className="w-40 mx-auto dark:hidden" />
        <img src={asset('logo-dark.svg')} alt="شعار أثر" className="w-40 mx-auto hidden dark:block" />
        <h1 className="text-3xl md:text-4xl font-bold mt-4">كل خطوة تترك أثرًا</h1>
        <p className="muted mt-3 leading-8">رحلتك نحو حياة أقرب إلى الله، تبدأ بخطوة صغيرة وتستمر بأثر كبير.</p>
        <div className="flex gap-3 justify-center mt-6">
          <Link to="/register" className="btn">إنشاء حساب</Link>
          <Link to="/login" className="btn-ghost">تسجيل الدخول</Link>
        </div>
      </header>

      <section className="grid gap-3 mt-14 md:grid-cols-3">
        {features.map(([t, d]) => (
          <div key={t} className="card"><h2 className="font-bold mb-1">{t}</h2><p className="muted text-sm leading-7">{d}</p></div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-bold mb-4">كيف تبدأ؟</h2>
        <ol className="grid gap-2">
          {steps.map((s, i) => (
            <li key={s} className="card flex items-center gap-3">
              <span className="w-8 h-8 rounded-full grid place-items-center text-white font-bold" style={{ background: 'var(--brand)' }}>{i + 1}</span>{s}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 card text-center">
        <h2 className="text-xl font-bold mb-1">المواسم الإيمانية</h2>
        <p className="muted text-sm leading-7">خطط رمضان والعشر من ذي الحجة وغيرها تظهر هنا بعد تسجيل الدخول، وتُدار من قِبل فريق أثر.</p>
      </section>
    </div>
  )
}
