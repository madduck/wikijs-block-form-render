export function findEditorBlock(element, name) {
  const preview = element.parentElement
  if (!preview?.matches('.visual-block-preview')) return null

  // ProseMirror 1.42.9 attaches its custom node view to the Wiki.js block wrapper.
  const wrapper = preview.parentElement
  const owner = wrapper?.pmViewDesc?.spec
  if (owner?.dom !== wrapper || owner?.preview !== preview) return null

  const { view } = owner
  if (!view || view.isDestroyed || typeof owner.getPos !== 'function') return null

  const pos = owner.getPos()
  if (pos == null) return null

  const node = view.state.doc.nodeAt(pos)
  if (!node || node !== owner.node || node.type.name !== 'block_component' || node.attrs.name !== name) {
    return null
  }
  return { view, pos, node }
}

export function applyBody(element, name, body) {
  const target = findEditorBlock(element, name)
  if (!target?.view.editable) return false

  const { view, pos, node } = target
  if (body !== node.attrs.body) {
    view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, body }))
  }
  return true
}
