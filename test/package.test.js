import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { definition } from '../src/definition.js'
import { parseFields, parseFormData } from '../src/form-data.js'

const output = new URL('../dist/block-form-render.wkblock', import.meta.url)

test('packages a version 1 Wiki.js manifest and module', async () => {
  const data = await readFile(output)
  assert.equal(data.toString('ascii', 0, 8), 'WKBLOCK\0')
  assert.equal(data.readUInt32BE(8), 1)

  const moduleOffset = 16 + data.readUInt32BE(12)
  const manifest = JSON.parse(gunzipSync(data.subarray(16, moduleOffset)))
  assert.equal(manifest.block, 'form-render')
  assert.deepEqual(manifest.definition, definition)
  const fenced = /^```json\n([\s\S]*)\n```$/.exec(manifest.definition.template)
  assert.ok(fenced)
  assert.deepEqual(parseFormData(fenced[1]), { heading: 'Page details', summary: 'Enter a summary in the form.' })
  const settings = manifest.definition.props.filter(prop => !prop.internal)
  assert.deepEqual(settings.map(({ name, type }) => [name, type]), [
    ['schema', 'string'], ['template', 'string']
  ])
  const fields = parseFields(settings[0].default)
  assert.deepEqual(fields.map(({ name }) => name), ['heading', 'summary'])
  assert.ok(fields.every(field => field.default === undefined))
  assert.equal(settings[1].default, '<h2>{{heading}}</h2><p>{{summary}}</p>')
  const example = settings[0].hint.match(/^\[\n[\s\S]*?^\]$/m)
  assert.ok(example)
  assert.deepEqual(parseFields(example[0]), [
    { name: 'title' },
    { name: 'due', type: 'date', label: 'Due date', hint: 'Choose a date.', default: '2026-12-04' }
  ])
  assert.equal(manifest.files.length, 1)

  const [file] = manifest.files
  assert.equal(file.path, 'block-form-render.js')
  const compressedModule = data.subarray(moduleOffset)
  assert.equal(compressedModule.length, file.compressedSize)
  const module = gunzipSync(compressedModule)
  assert.equal(module.length, file.size)
  assert.equal(createHash('sha256').update(module).digest('hex'), file.sha256)

  const check = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: module })
  assert.ifError(check.error)
  assert.equal(check.status, 0, check.stderr.toString())
})
