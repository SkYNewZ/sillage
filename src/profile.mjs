import { existsSync, readFileSync } from 'node:fs'

export const profile = existsSync('profile.json') ? JSON.parse(readFileSync('profile.json', 'utf8')) : {}
