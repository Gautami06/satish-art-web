import { useEffect } from 'react'

const BASE = 'Satish Art – Election Materials, Kedgaon (Pune)'

/** Sets the browser tab title for the current page. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Satish Art` : BASE
  }, [title])
}
