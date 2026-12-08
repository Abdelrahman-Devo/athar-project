import { useEffect, useState, type AnchorHTMLAttributes } from 'react'

const read = (): string => {
  const h = window.location.hash.replace(/^#/, '')
  return h.startsWith('/') ? h : '/today'
}

export function usePath(): string {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => { setPath(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}

export const navigate = (to: string): void => { window.location.hash = to }

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={`#${to}`} {...rest} />
}
