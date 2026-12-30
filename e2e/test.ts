import { test as base } from '@playwright/test'

/**
 * Ohne `keepAudio` scheitert das Vorladen aller Aufnahmen sofort, sonst bremst es lange Tests aus.
 * Nur `storeClips` lädt mit Zeitlimit. Beim Abspielen kommen einzelne Aufnahmen deshalb trotzdem an.
 */
export const test = base.extend<{ keepAudio: boolean }>({
  keepAudio: [false, { option: true }],
  context: async ({ context, keepAudio }, use) => {
    if (!keepAudio) {
      await context.addInitScript(() => {
        const original = window.fetch.bind(window)
        window.fetch = (input, init) => (init?.signal && String(input).includes('/audio/') ? Promise.reject(new TypeError('Vorladen aus')) : original(input, init))
      })
    }
    await use(context)
  },
})
