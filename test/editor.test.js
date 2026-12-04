import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyBody, findEditorBlock, syncNativeProperties } from '../src/editor.js'
import { decodeSetting, encodeSetting, formBody } from '../src/form-data.js'

function editorFixture() {
  const node = {
    type: { name: 'block_component' },
    attrs: { name: 'form-render', body: 'old body', blockAttrs: { class: 'example' } }
  }
  const changes = []
  const view = {
    editable: true,
    state: {
      doc: { nodeAt: pos => pos === 7 ? node : null },
      tr: { setNodeMarkup: (pos, type, attrs) => ({ pos, type, attrs }) }
    },
    dispatch: change => changes.push(change)
  }
  const wrapper = {}
  const preview = { matches: selector => selector === '.visual-block-preview', parentElement: wrapper }
  const owner = { dom: wrapper, preview, node, view, getPos: () => 7 }
  wrapper.pmViewDesc = { spec: owner }
  const element = { parentElement: preview }
  return { element, node, view, changes, owner }
}

test('changes only the body of the block that owns the preview', () => {
  const { element, node, changes } = editorFixture()
  assert.equal(applyBody(element, 'form-render', 'old body'), true)
  assert.deepEqual(changes, [])
  assert.equal(applyBody(element, 'form-render', 'new body'), true)
  assert.deepEqual(changes, [{
    pos: 7,
    type: undefined,
    attrs: { ...node.attrs, body: 'new body' }
  }])
})

test('does not use a read-only editor, detached block or wrong node', () => {
  const { element, view, changes, owner } = editorFixture()
  view.editable = false
  assert.equal(applyBody(element, 'form-render', 'new body'), false)
  view.editable = true
  assert.equal(findEditorBlock(element, 'another-block'), null)
  owner.getPos = () => undefined
  assert.equal(applyBody(element, 'form-render', 'new body'), false)
  assert.equal(findEditorBlock({ parentElement: null }, 'form-render'), null)
  assert.deepEqual(changes, [])
})

test('seeds the native dialog and saves its result as encoded properties', () => {
  const { element, node, changes, owner } = editorFixture()
  const opened = []
  const context = {
    editBlockParams: (node, pos) => opened.push({ node, pos })
  }
  owner.context = context
  owner.dom.addEventListener = () => {}
  const readSettings = () => ({ schema: '[{"name":"title"}]', template: '{{title}}' })
  const body = formBody({ title: 'Saved title' })
  const writeBody = () => body
  syncNativeProperties(element, 'form-render', readSettings, writeBody)
  owner.context.editBlockParams(node, 7)
  assert.deepEqual(opened, [{ pos: 7, node: {
    type: node.type,
    attrs: { ...node.attrs, blockAttrs: { class: 'example', ...readSettings() } }
  } }])
  assert.deepEqual(node.attrs.blockAttrs, { class: 'example' })
  assert.deepEqual(changes, [])

  const settings = { schema: '[{"name":"title","label":"Author\'s title"}]', template: '<p class="lead">{{title}}</p>' }
  node.attrs.blockAttrs = settings
  syncNativeProperties(element, 'form-render', readSettings, writeBody)
  assert.equal(changes.length, 1)
  const { pos, attrs } = changes[0]
  assert.equal(pos, 7)
  assert.equal(attrs.body, body)
  assert.equal(attrs.blockAttrs.class, 'example')
  assert.equal(decodeSetting(attrs.blockAttrs.schema), settings.schema)
  assert.equal(decodeSetting(attrs.blockAttrs.template), settings.template)
  node.attrs = attrs
  syncNativeProperties(element, 'form-render', readSettings, writeBody)
  assert.equal(changes.length, 1)
  assert.notEqual(owner.context, context)
  assert.equal(opened.length, 1)
})

test('does not rewrite saved settings when opened, and preserves a cleared template on Apply', () => {
  const { element, node, changes, owner } = editorFixture()
  owner.context = { editBlockParams: () => {} }
  owner.dom.addEventListener = () => {}
  const readSettings = () => ({ schema: '[]', template: '<p>Previous</p>' })
  const writeBody = () => node.attrs.body
  node.attrs.blockAttrs = { schema: encodeSetting('[]'), template: encodeSetting('<p>Previous</p>') }
  syncNativeProperties(element, 'form-render', readSettings, writeBody)
  owner.context.editBlockParams(node, 7)
  syncNativeProperties(element, 'form-render', readSettings, writeBody)
  assert.deepEqual(changes, [])

  // Wiki.js omits empty properties from the dialog result.
  node.attrs.blockAttrs = { schema: '[]' }
  syncNativeProperties(element, 'form-render', readSettings, writeBody)
  assert.equal(changes.length, 1)
  assert.equal(changes[0].attrs.blockAttrs.template, encodeSetting(''))
})

test('leaves other blocks with the native opener when Wiki.js reuses a view', () => {
  const { element, node, owner } = editorFixture()
  const opened = []
  owner.context = { editBlockParams: (node, pos) => opened.push({ node, pos }) }
  owner.dom.addEventListener = () => {}
  syncNativeProperties(element, 'form-render', () => ({ schema: '[]' }), formBody)

  const other = { ...node, attrs: { name: 'spoiler', blockAttrs: { label: 'Spoiler' } } }
  owner.context.editBlockParams(other, 7)
  assert.deepEqual(opened, [{ node: other, pos: 7 }])
})
