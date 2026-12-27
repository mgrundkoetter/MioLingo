export type App = { code: string; name: string; path: string; storage: string; language: string; description: string; color: string; speech: string; narrator: string }

export const code: string
export const languages: string[]
export function packDir(language?: string): string
export function appOf(language?: string): App
export function parseContent(source: string, language?: string): unknown
export function readContent(file: string, language?: string): unknown
export function readUnits(language?: string): unknown[]
