import { Component, type ReactNode } from 'react'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div dir="rtl" style={{ padding: 24, fontFamily: 'system-ui', maxWidth: 480, margin: '40px auto' }}>
        <h1 style={{ fontSize: 20 }}>حدث خطأ غير متوقع</h1>
        <p>حاول تحديث الصفحة. إن تكرر الخطأ أرسل النص التالي للمطوّر:</p>
        <pre dir="ltr" style={{ whiteSpace: 'pre-wrap', background: '#eee', padding: 12, borderRadius: 8 }}>{this.state.error.message}</pre>
      </div>
    )
  }
}
