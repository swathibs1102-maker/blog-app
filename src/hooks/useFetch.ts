import { useEffect, useState } from 'react'

// Fetches JSON whenever the URL changes.
function useFetch<T = unknown>(url: string) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!url) {
      setData(null)
      setLoading(false)
      setError('')
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Request failed (${response.status})`)
        return response.json()
      })
      .then((result: T) => setData(result))
      .catch((fetchError) => {
        if (!(fetchError instanceof Error && fetchError.name === 'AbortError')) {
          setError(fetchError instanceof Error ? fetchError.message || 'Something went wrong' : 'Something went wrong')
          setData(null)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [url])

  return { data, loading, error }
}

export default useFetch
