// The local browser injects an image callback that reports an uncaught rejection
// against the document URL. Keep it in the console without blocking the draw.
// Install before Next dev tools register their capture listener.
export const previewDiagnostics = `(() => {
  if (location.pathname !== '/christmas/draw') return
  function onRejected(event) {
    const error = event.reason
    if (error?.name !== 'TypeError' || error.message !== 'Failed to fetch') return
    const stack = String(error.stack)
    if (!stack.includes('HTMLImageElement.onload') || !stack.includes(location.href + ':')) return
    const failed = performance.getEntriesByType('resource').some(entry => {
      const resource = entry
      return resource.initiatorType === 'fetch' && resource.responseStatus === 0 &&
        resource.name.startsWith('https://d58l0mcmybkg2.cloudfront.net/') &&
        Math.abs(performance.now() - resource.responseEnd) < 500
    })
    if (!failed) return
    console.warn('External preview image callback failed', error)
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  window.addEventListener('unhandledrejection', onRejected, true)
})()`
