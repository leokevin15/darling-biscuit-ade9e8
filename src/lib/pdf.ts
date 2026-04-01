export const exportToPDF = async (elementId: string, filename: string) => {
  return new Promise<void>((resolve, reject) => {
    const loadScript = () =>
      new Promise<void>((res, rej) => {
        if ((window as any).html2pdf) { res(); return }
        const s = document.createElement('script')
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
        s.onload = () => res()
        s.onerror = () => rej(new Error('Failed to load html2pdf'))
        document.head.appendChild(s)
      })

    loadScript()
      .then(() => {
        const el = document.getElementById(elementId)
        if (!el) { reject(new Error('Element not found')); return }
        ;(window as any)
          .html2pdf()
          .set({
            margin: 10,
            filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
          })
          .from(el)
          .save()
          .then(resolve)
      })
      .catch(reject)
  })
}
