import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyBody, findEditorBlock, syncNativeProperties } from '../src/editor.js'
import { formBody } from '../src/form-data.js'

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

test('seeds the native dialog and stores its result in the body without changing quotes', () => {
  const { element, node, changes, owner } = editorFixture()
  const opened = []
  const context = {
    editBlockParams: (node, pos) => opened.push({ node, pos })
  }
  owner.context = context
  owner.dom.addEventListener = () => {}
  const readSettings = () => ({ schema: '[{"name":"title"}]', template: '{{title}}' })
  const writeSettings = values => formBody(values)
  syncNativeProperties(element, 'form-render', readSettings, writeSettings)
  owner.context.editBlockParams(node, 7)
  assert.deepEqual(opened, [{ pos: 7, node: {
    type: node.type,
    attrs: { ...node.attrs, blockAttrs: { class: 'example', ...readSettings() } }
  } }])
  assert.deepEqual(node.attrs.blockAttrs, { class: 'example' })
  assert.deepEqual(changes, [])

  const settings = { schema: '[{"name":"title","label":"Author\'s title"}]', template: '<p class="lead">{{title}}</p>' }
  node.attrs.blockAttrs = settings
  syncNativeProperties(element, 'form-render', readSettings, writeSettings)
  assert.deepEqual(changes, [{
    pos: 7,
    type: undefined,
    attrs: { ...node.attrs, blockAttrs: { class: 'example' }, body: formBody(settings) }
  }])
  assert.notEqual(owner.context, context)
  assert.equal(opened.length, 1)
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
