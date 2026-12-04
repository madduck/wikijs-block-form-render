import { LitElement, css, html, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { ref } from 'lit/directives/ref.js'
import { repeat } from 'lit/directives/repeat.js'
import { definition } from './definition.js'
import { applyBody, findEditorBlock } from './editor.js'
import { formBody, parseFields, parseFormData } from './form-data.js'
import form from './form.json' with { type: 'json' }
import { interpolate, setOutput } from './template.js'

const defaultSchema = JSON.stringify(form.fields, null, 2)
const legacyFields = new Set(form.fields.map(({ name }) => name))

class FormRender extends LitElement {
  static definition = definition

  static properties = {
    ...Object.fromEntries(definition.props.map(({ name }) => [
      `_${name}`, { attribute: name, type: String }
    ])),
    _applyError: { state: true },
    _draft: { state: true },
    _properties: { state: true }
  }

  static styles = css`
    :host {
      display: block;
    }

    .output {
      overflow: auto;
      overflow-wrap: anywhere;
    }

    .output img {
      max-width: 100%;
      height: auto;
    }

    .editor {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: .75rem;
      align-items: start;
    }

    .preview {
      padding: .75rem;
    }

    .preview > h2 {
      margin: 0 0 .75rem;
      font-size: 1em;
    }

    .properties {
      margin: .75rem .75rem 0;
    }

    dialog {
      box-sizing: border-box;
      width: min(42rem, calc(100% - 2rem));
    }

    dialog h2 {
      margin: 0;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: .75rem;
    }

    form, label {
      display: grid;
      gap: .35rem;
    }

    form {
      gap: .75rem;
      padding: .75rem;
    }

    input, textarea, button {
      min-width: 0;
      font: inherit;
    }

    button {
      justify-self: start;
    }
  `

  get _savedData() {
    return parseFormData(this.querySelector('pre > code')?.textContent ?? '{}')
  }

  _updateDraft({ target: { name, value } }) {
    this._draft = { ...this._draft, [name]: value }
  }

  _commit(data) {
    const preview = this.parentElement
    this._applyError = !applyBody(this, definition.block, formBody(data))
    if (this._applyError) return null
    this._draft = undefined
    return preview.firstElementChild
  }

  async _applyOnBlur({ target, currentTarget: form, relatedTarget }) {
    if (!Object.hasOwn(this._draft ?? {}, target.name)) return

    const nextField = relatedTarget?.form === form ? relatedTarget.name : ''
    const nextProperties = relatedTarget === this.renderRoot.querySelector('button.properties')
    // Let the browser finish moving focus before Wiki.js replaces the block preview.
    await Promise.resolve()
    if (!this.isConnected || !this._draft) return
    const replacement = this._commit({ ...this._savedData, ...this._draft })
    if ((!nextField && !nextProperties) || !replacement || replacement === this) return

    await replacement.updateComplete
    if (replacement.isConnected && this.ownerDocument.activeElement === this.ownerDocument.body) {
      const target = nextProperties ? replacement.renderRoot.querySelector('button.properties') :
        replacement.renderRoot.querySelector('form.values')?.elements.namedItem(nextField)
      target?.focus({ preventScroll: true })
    }
  }

  async _openProperties() {
    // A pointer click opens Properties even when a value still has focus.
    const editor = this._draft ? this._commit({ ...this._savedData, ...this._draft }) : this
    if (!editor) return
    await editor.updateComplete
    if (!editor.isConnected) return
    editor.renderRoot.querySelector('button.properties').focus({ preventScroll: true })
    editor.renderRoot.querySelector('dialog').showModal()
  }

  _updateProperties({ target: { name, value } }) {
    this._properties = { ...this._properties, [name]: value }
  }

  _closeProperties() {
    this._properties = undefined
    this._applyError = false
  }

  async _applyProperties(event) {
    event.preventDefault()
    const dialog = event.currentTarget.closest('dialog')
    const { schema, format } = Object.fromEntries(new FormData(event.currentTarget))
    const fields = parseFields(schema)
    if (!fields) return

    const saved = this._savedData
    const data = Object.fromEntries(fields.flatMap(({ name }) =>
      Object.hasOwn(saved, name) ? [[name, saved[name]]] : []
    ))
    const replacement = this._commit({ ...data, schema, format })
    if (!replacement) return
    dialog.close()
    await replacement.updateComplete
    if (replacement.isConnected) {
      replacement.renderRoot.querySelector('button.properties')?.focus({ preventScroll: true })
    }
  }

  _renderOutput(fields, { format, ...values }) {
    const markup = interpolate(format, values, fields)
    return html`<div class="output" ${ref(element => {
      if (element) setOutput(element, markup)
    })}></div>`
  }

  render() {
    const data = this._savedData
    if (data === null) {
      return html`<p>Invalid form data. Check the JSON in the page source.</p>`
    }

    const schema = data.schema ?? defaultSchema
    const fields = parseFields(schema)
    const draft = { ...data, ...this._draft }
    const props = Object.fromEntries((fields ?? []).map(({ name, default: fallback }) => [
      name, Object.hasOwn(draft, name) ? draft[name] :
        (legacyFields.has(name) ? this[`_${name}`] : undefined) ?? fallback ?? ''
    ]))
    props.format = draft.format ?? this._format ?? form.outputTemplate
    if (findEditorBlock(this, definition.block)) {
      const draftSchema = this._properties?.schema ?? schema
      const validSchema = parseFields(draftSchema) !== null
      const error = this._applyError ? html`<p role="alert">Could not apply the changes. Make sure that you can edit the page, then try again.</p>` : ''
      return html`
        <button
          class="properties"
          type="button"
          aria-haspopup="dialog"
          @mousedown=${event => event.preventDefault()}
          @click=${this._openProperties}>
          Properties
        </button>
        <dialog aria-labelledby="properties-title" @close=${this._closeProperties}>
          <form @input=${this._updateProperties} @submit=${this._applyProperties}>
            <h2 id="properties-title">Form properties</h2>
            <label>
              <span>Form definition (JSON)</span>
              <textarea name="schema" rows="8" .value=${live(draftSchema)}></textarea>
            </label>
            ${!validSchema ? html`<p role="alert">Enter a JSON array with unique field names and supported field properties.</p>` : ''}
            <label>
              <span>Output template</span>
              <textarea name="format" rows="3" .value=${live(this._properties?.format ?? props.format)}></textarea>
            </label>
            ${error}
            <div class="dialog-actions">
              <button type="button" @click=${event => event.currentTarget.closest('dialog').close()}>Cancel</button>
              <button type="submit" ?disabled=${!validSchema}>Apply</button>
            </div>
          </form>
        </dialog>
        <div class="editor">
          <form class="values" @input=${this._updateDraft} @focusout=${this._applyOnBlur} @submit=${event => event.preventDefault()}>
            ${repeat(fields ?? [], field => field.name, ({ name, label, hint, type = 'text' }) => html`
              <label>
                <span>${label ?? name}</span>
                <input
                  name=${name}
                  type=${type}
                  step=${type === 'time' || type === 'datetime-local' ? '1' : nothing}
                  .value=${live(props[name])}>
                ${hint ? html`<small>${hint}</small>` : ''}
              </label>
            `)}
            <small>Changes apply when you leave a field. Save the page to keep them.</small>
            ${error}
          </form>
          <section class="preview" aria-label="Preview">
            <h2>Preview</h2>
            ${fields ? this._renderOutput(fields, props) : html`<p>Fix the form definition in Properties.</p>`}
          </section>
        </div>
      `
    }

    if (!fields) {
      return html`<p>Invalid form definition. Check the JSON in the page source.</p>`
    }

    return html`
      ${this.parentElement?.matches('.visual-block-preview')
        ? html`<p>This version of the Visual editor does not support editing this form.</p>`
        : ''}
      ${this._renderOutput(fields, props)}
    `
  }
}

customElements.define(`block-${definition.block}`, FormRender)
