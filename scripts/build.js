import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { definition } from '../src/definition.js'

const filename = `block-${definition.block}.js`
const dist = new URL('../dist/', import.meta.url)
const { outputFiles: [{ contents }] } = await build({
  entryPoints: [fileURLToPath(new URL('../src/component.js', import.meta.url))],
  outfile: filename,
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  legalComments: 'inline'
})

const modulePayload = gzipSync(contents)
const manifestPayload = gzipSync(JSON.stringify({
  block: definition.block,
  definition,
  packagedAt: new Date().toISOString(),
  packagedWith: '3.0.0-dev',
  files: [{
    path: filename,
    size: contents.length,
    compressedSize: modulePayload.length,
    sha256: createHash('sha256').update(contents).digest('hex')
  }]
}))

const header = Buffer.alloc(16)
header.write('WKBLOCK\0', 0, 'ascii')
header.writeUInt32BE(1, 8)
header.writeUInt32BE(manifestPayload.length, 12)

await mkdir(dist, { recursive: true })
const output = `block-${definition.block}.wkblock`
await writeFile(new URL(output, dist), Buffer.concat([header, manifestPayload, modulePayload]))
console.log(`Built dist/${output}`)
