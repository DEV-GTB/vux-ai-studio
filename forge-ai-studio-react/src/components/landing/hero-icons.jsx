/**
 * Small inline icon set for the holographic capability panels.
 * Keeping them local avoids adding an icon package and keeps the hero CSS-only.
 */

const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
  focusable: 'false',
}

export function ChatIcon(props) {
  return (
    <svg {...base} {...props}>
      <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.9 8.9 0 0 1-4-.9L3 20.5l1.6-5.1a8.3 8.3 0 0 1-.9-3.9A8.4 8.4 0 0 1 12.2 3 8.4 8.4 0 0 1 21 11.5Z" />
      <path d="M8.5 11.5h.01M12.2 11.5h.01M15.9 11.5h.01" />
    </svg>
  )
}

export function ImageIcon(props) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <circle cx="8.6" cy="9.6" r="1.6" />
      <path d="m4 17 4.6-4.6a2 2 0 0 1 2.8 0L15 16m2-2.2 1.5-1.5a2 2 0 0 1 2.8 0L21 14.3" />
    </svg>
  )
}

export function CodeIcon(props) {
  return (
    <svg {...base} {...props}>
      <path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4" />
      <path d="m13.2 5.5-2.4 13" />
    </svg>
  )
}

export function ResearchIcon(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.4 15.4 4.4 4.4" />
      <path d="M8.2 10.8h5.2M10.8 8.2v5.2" />
    </svg>
  )
}

export function SparkIcon(props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" />
    </svg>
  )
}
