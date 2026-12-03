import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(root, '../docs/video/weidinggao_demo.mp4')
const dst = resolve(root, '../backend/app/static/video/weidinggao_demo.mp4')

if (existsSync(src)) {
  mkdirSync(dirname(dst), { recursive: true })
  copyFileSync(src, dst)
  console.log('copied demo video into static/video')
} else {
  console.log('demo video not found, skipped')
}
