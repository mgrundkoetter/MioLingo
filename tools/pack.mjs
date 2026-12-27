// Zugriff auf ein Sprachpaket. SPRACHE wählt es aus, ohne Angabe ist es Italienisch.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const root = new URL('../sprachen/', import.meta.url)

export const code = process.env.SPRACHE ?? 'it'
export const packDir = (language = code) => fileURLToPath(new URL(`${language}/`, root))
export const appOf = (language = code) => JSON.parse(readFileSync(`${packDir(language)}app.json`, 'utf8'))
export const languages = readdirSync(root).filter((name) => existsSync(new URL(`${name}/app.json`, root)))

/** Die Inhalte nennen ihre Sprache beim Kürzel (`it:`, `en:`), der Code kennt nur `text`. */
function unifyKeys(value, language) {
  if (Array.isArray(value)) return value.map((v) => unifyKeys(v, language))
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key === language ? 'text' : key, unifyKeys(v, language)]))
}

export const parseContent = (source, language = code) => unifyKeys(parse(source), language)
export const readContent = (file, language = code) => parseContent(readFileSync(`${packDir(language)}${file}`, 'utf8'), language)
export const readUnits = (language = code) =>
  readdirSync(`${packDir(language)}units`)
    .filter((file) => file.endsWith('.yaml'))
    .sort()
    .map((file) => readContent(`units/${file}`, language))
