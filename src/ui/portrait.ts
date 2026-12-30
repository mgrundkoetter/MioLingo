const SIZE = 512
const STYLES = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'opacity']

/** Macht aus einer gezeichneten Figur ein PNG, denn der Sperrbildschirm nimmt nur Pixelbilder. Die Farben aus dem Stylesheet wandern dafür in die Kopie. */
export async function portraitOf(figure: SVGSVGElement): Promise<string> {
  const copy = figure.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', `${SIZE}`)
  copy.setAttribute('height', `${SIZE}`)
  const copies = copy.querySelectorAll<SVGElement>('*')
  figure.querySelectorAll('*').forEach((element, i) => {
    const style = getComputedStyle(element)
    for (const name of STYLES) copies[i]!.style.setProperty(name, style.getPropertyValue(name))
  })

  const image = new Image()
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  await image.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  canvas.getContext('2d')!.drawImage(image, 0, 0, SIZE, SIZE)
  return canvas.toDataURL('image/png')
}
