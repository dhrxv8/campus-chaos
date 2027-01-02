// Paints ground tiles away from the page, so that crossing the campus does not stall a frame.
import { drawDistrict } from '../geo/cartography.js'

onmessage = ({ data }) => {
  // The far sheet asks for the whole map at once, a tile for its own square.
  const { x = 0, z = 0, size, w = size, h = size, pixels } = data
  const canvas = new OffscreenCanvas(pixels, pixels), c = canvas.getContext('2d')
  // Painted upside down: a picture sent back this way cannot be flipped when it is uploaded.
  c.translate(0, pixels)
  c.scale(pixels / w, -pixels / h)
  c.translate(-x, -z)
  drawDistrict(c, x, z, w, h)
  const bitmap = canvas.transferToImageBitmap()
  postMessage({ ...data, bitmap }, [bitmap])
}
