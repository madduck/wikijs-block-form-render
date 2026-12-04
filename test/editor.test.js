import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyBody, findEditorBlock } from '../src/editor.js'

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
