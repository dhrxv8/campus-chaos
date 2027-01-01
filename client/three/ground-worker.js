// Paints ground tiles away from the page, so that crossing the campus does not stall a frame.
import { drawDistrict } from '../geo/cartography.js'

onmessage = ({ data }) => {
  const { x, z, size, pixels } = data
  const canvas = new OffscreenCanvas(pixels, pixels), c = canvas.getContext('2d')
  // Painted upside down: a picture sent back this way cannot be flipped when it is uploaded.
  c.translate(0, pixels)
  c.scale(pixels / size, -pixels / size)
  c.translate(-x, -z)
  drawDistrict(c, x, z, size, size)
  const bitmap = canvas.transferToImageBitmap()
  postMessage({ ...data, bitmap }, [bitmap])
}
