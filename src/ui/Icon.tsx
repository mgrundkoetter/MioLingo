const PATHS = {
  back: 'M15 5l-7 7 7 7',
  pencil: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z',
  check: 'M5 13l5 5L19 7',
  cross: 'M6 6l12 12M18 6L6 18',
  download: 'M12 4v11M7 10.5l5 5 5-5M4 20h16',
  upload: 'M12 15.5v-11M7 9l5-5 5 5M4 20h16',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H3.5C3.5 9 5 10.5 7.5 10.5M17 5.5h3.5c0 3.5-1.5 5-4 5M12 14v5.5M8 20h8',
}

export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)

/** Gefülltes Dreieck für alles, was startet oder abspielt */
export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
)
