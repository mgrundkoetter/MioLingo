import { useEffect, useState } from 'react'
import { toDay } from '../core/dates'

/** Der heutige Tag, auch wenn die App über Nacht offen bleibt. */
export function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    const update = () => setToday(toDay(new Date()))
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return today
}

export function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const update = () => {
      setHash(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return hash
}
