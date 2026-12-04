import { encodeSetting } from './form-data.js'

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
  return { view, pos, node, owner }
}

const propertyBindings = new WeakMap()

export function syncNativeProperties(element, name, readSettings, writeBody) {
  const target = findEditorBlock(element, name)
  if (!target) return

  const { owner, view, pos, node } = target
  let binding = propertyBindings.get(owner)
  if (!binding) {
    const context = owner.context
    if (typeof context?.editBlockParams !== 'function') return

    binding = {}
    propertyBindings.set(owner, binding)
    // Seed Wiki.js's own dialog with readable values without changing the document on open.
    owner.context = {
      ...context,
      editBlockParams(current, position) {
        if (current.attrs.name !== name) return context.editBlockParams(current, position)
        if (!owner.view.editable) return
        const settings = binding.readSettings()
        const attrs = owner.node.attrs
        binding.pending = { blockAttrs: attrs.blockAttrs }
        return context.editBlockParams({
          type: current.type,
          attrs: { ...attrs, blockAttrs: { ...attrs.blockAttrs, ...settings } }
        }, position)
      }
    }

    owner.dom.addEventListener('mousedown', event => {
      if (owner.node.attrs.name === name && context.hasProps(name) &&
        event.target.closest('button') === owner.dom.querySelector('.visual-node-action')) {
        // Let the Settings click reach Wiki.js before a blur can replace its button.
        event.preventDefault()
      }
    })
  }
  binding.readSettings = readSettings

  const { blockAttrs: attrs } = node.attrs
  const pending = binding.pending
  if (!view.editable || !pending || attrs === pending.blockAttrs || !attrs?.schema) return

  // Wiki.js writes the dialog result as plain attributes. Encode them before its
  // Markdown writer can damage quotes or line breaks.
  const { schema, template = '' } = attrs
  binding.pending = undefined
  view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, {
    ...node.attrs,
    blockAttrs: {
      ...pending.blockAttrs,
      ...attrs,
      schema: encodeSetting(schema),
      template: encodeSetting(template)
    },
    body: writeBody(schema)
  }))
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
