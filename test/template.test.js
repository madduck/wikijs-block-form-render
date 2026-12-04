import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderText } from '../src/template.js'

const values = { heading: 'Page details', summary: '<em>{{heading}}</em>' }

test('fills repeated placeholders without treating field values as templates', () => {
  assert.equal(
    renderText('{{ heading }}: {{summary}}\n{{heading}}', values),
    'Page details: <em>{{heading}}</em>\nPage details'
  )
})

test('preserves unknown placeholders and accepts empty values', () => {
  assert.equal(renderText('{{missing}} {{constructor}} {{summary}}', { summary: '' }), '{{missing}} {{constructor}} ')
})
