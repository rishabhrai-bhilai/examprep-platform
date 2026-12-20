import { Download } from 'lucide-react'
import { devicePlatform } from '../utils/installApp'

// The mark of the system the visitor is on, for the "install the app" button:
// Android, Apple (iPhone, iPad, Mac) or Windows; a download arrow elsewhere.
const PATHS = {
  // Head with antennae; the eyes are cut out
  android: (
    <>
      <path fillRule="evenodd" d="M2.5 18.5a9.5 9.5 0 0 1 19 0ZM8.4 14.6a1.2 1.2 0 1 0 0 .01Zm7.2 0a1.2 1.2 0 1 0 0 .01Z" />
      <path d="m7.3 10.9-1.9-3.3M16.7 10.9l1.9-3.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  apple: (
    <>
      <path d="M16.6 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.7 0 0-2.5-1-2.5-3.7Z" />
      <path d="M14.3 5.9c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3Z" />
    </>
  ),
  windows: (
    <>
      <rect x="3" y="3" width="8.4" height="8.4" rx=".4" />
      <rect x="12.6" y="3" width="8.4" height="8.4" rx=".4" />
      <rect x="3" y="12.6" width="8.4" height="8.4" rx=".4" />
      <rect x="12.6" y="12.6" width="8.4" height="8.4" rx=".4" />
    </>
  )
}

export default function PlatformIcon({ platform = devicePlatform(), size = 18, className = '' }) {
  if (!PATHS[platform]) return <Download size={size} className={className} />
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      {PATHS[platform]}
    </svg>
  )
}
