// Preloaded by tests/run-browser.js into every browser check. It gives them all the same browser:
// muted, the one named by PLAYWRIGHT_CHROMIUM if set, and on a machine without a graphics card
// one that only paints when a check asks for a picture, with longer default waits.
import { chromium } from 'playwright-core'
import { skipPainting, slowPaint } from './no-gpu.js'
const launch = chromium.launch.bind(chromium), path = process.env.PLAYWRIGHT_CHROMIUM
chromium.launch = async ({ channel, ...options } = {}) => {
  const browser = await launch({
    ...options,
    ...(path ? { executablePath: path } : { channel }),
    args: [...(options.args || []), '--mute-audio'],
  })
  const newContext = browser.newContext.bind(browser)
  browser.newContext = async (o) => {
    const context = await newContext(o)
    await skipPainting(context)
    if (slowPaint) {
      context.setDefaultNavigationTimeout(180000)
      context.setDefaultTimeout(180000)
    }
    return context
  }
  browser.newPage = async (o) => (await browser.newContext(o)).newPage()
  return browser
}
