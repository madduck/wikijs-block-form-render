import assert from 'node:assert/strict'
import { test } from 'node:test'
import { interpolate, setOutput } from '../src/template.js'

const values = { heading: 'Page details', summary: '<em>{{heading}}</em>' }

test('fills repeated placeholders without treating field values as templates', () => {
  assert.equal(
    interpolate('{{ heading }}: {{summary}}\n{{heading}}', values),
    'Page details: <em>{{heading}}</em>\nPage details'
  )
})

test('preserves unknown placeholders and accepts empty values', () => {
  assert.equal(interpolate('{{missing}} {{constructor}} {{summary}}', { summary: '' }), '{{missing}} {{constructor}} ')
})

test('passes the expanded HTML to the browser sanitizer', () => {
  const received = []
  const element = { setHTML: markup => received.push(markup) }
  setOutput(element, interpolate('<p>{{summary}}</p>', values))
  assert.deepEqual(received, ['<p><em>{{heading}}</em></p>'])
})

test('uses text when the browser has no safe HTML renderer', () => {
  const element = { textContent: '' }
  setOutput(element, '<p>Example</p>')
  assert.deepEqual(element, { textContent: '<p>Example</p>' })
})
