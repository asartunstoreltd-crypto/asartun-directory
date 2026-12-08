/**
 * Sets the browser tab title for a page, and puts the old one back when the
 * person leaves the page.
 * Location: src/hooks/usePageTitle.js
 */
import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = title
    return () => {
      document.title = previous
    }
  }, [title])
}
