// Saves the stickers on qr-stickers.html as PNG images, drawn on a canvas.
const WIDTH = 800
const HEIGHT = 1100
const FONT = "'Noto Sans Thai', 'Leelawadee UI', sans-serif"

async function draw(g, figure, x, y) {
  // An SVG used as an image needs its own size.
  const svg = figure.querySelector('svg').outerHTML.replace('<svg ', '<svg width="640" height="640" ')
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await image.decode()
  g.drawImage(image, x + 80, y + 20)

  let line = y + 720
  for (const part of figure.querySelector('figcaption').children) {
    const isNote = part.tagName === 'EM'
    const isBold = part.tagName === 'B' || (isNote && part.previousElementSibling.tagName !== 'EM')
    const size = part.tagName === 'CODE' ? 28 : 40
    g.font = `${isBold ? 'bold ' : ''}${size}px ${FONT}`
    g.fillStyle = isNote ? '#0b3f99' : '#000'
    g.fillText(part.textContent, x + WIDTH / 2, line, WIDTH - 40)
    line += 62
  }
}

async function save(figures, columns, name) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * columns
  canvas.height = HEIGHT * Math.ceil(figures.length / columns)
  const g = canvas.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.textAlign = 'center'
  for (const [i, figure] of figures.entries()) {
    await draw(g, figure, (i % columns) * WIDTH, Math.floor(i / columns) * HEIGHT)
  }
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = `${name}.png`
  link.click()
}

const figures = [...document.querySelectorAll('figure')]
for (const figure of figures) {
  const name = `medistock-${figure.querySelector('b').textContent.replace(' · ', '-')}`
  figure.querySelector('button').onclick = () => save([figure], 1, name)
}
document.querySelector('#all').onclick = () => save(figures, 3, 'medistock-qr-all')
