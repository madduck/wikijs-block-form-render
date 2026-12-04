import { LitElement, css, html, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { ref } from 'lit/directives/ref.js'
import { repeat } from 'lit/directives/repeat.js'
import { definition } from './definition.js'
import { applyBody, findEditorBlock, syncNativeProperties } from './editor.js'
import { formBody, parseFields, parseFormData } from './form-data.js'
import form from './form.json' with { type: 'json' }
import { useTextareas } from './settings.js'
import { interpolate, setOutput } from './template.js'

const legacyFields = new Set(form.fields.map(({ name }) => name))
const settingsProps = definition.props.filter(prop => !prop.internal)

class FormRender extends LitElement {
  static definition = definition

  static properties = {
    ...Object.fromEntries(definition.props.map(({ name }) => [
      `_${name}`, { attribute: name, type: String }
    ])),
    _applyError: { state: true },
    _draft: { state: true }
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

    form, label {
      display: grid;
      gap: .35rem;
    }

    form {
      gap: .75rem;
      padding: .75rem;
    }

    input {
      min-width: 0;
      font: inherit;
    }
  `

  get _savedData() {
    return parseFormData(this.querySelector('pre > code')?.textContent ?? '{}')
  }

  firstUpdated() {
    const saved = this._savedData
    if (!saved) return

    syncNativeProperties(this, definition.block, t => {
      if (this._draft) this._commit({ ...saved, ...this._draft })
      const settings = {
        schema: this._schema ?? saved.schema ?? '',
        template: this._template ?? saved.format ?? this._format ?? ''
      }
      useTextareas(this.ownerDocument, t('editor.blockParams.title', { name: definition.name }), settingsProps, settings)
      return settings
    }, ({ schema = saved.schema ?? '', template }) => {
      const fields = parseFields(schema)
      const values = fields ? Object.fromEntries(fields.flatMap(({ name }) =>
        Object.hasOwn(saved, name) ? [[name, saved[name]]] : []
      )) : saved
      return formBody({ ...values, schema, format: template ?? saved.format ?? this._format ?? '' })
    })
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
    const wrapper = this.parentElement.parentElement
    const buttons = '.visual-node-header .visual-node-action'
    const nextAction = [...wrapper.querySelectorAll(buttons)].indexOf(relatedTarget)
    // Let the browser finish moving focus before Wiki.js replaces the block preview.
    await Promise.resolve()
    if (!this.isConnected || !this._draft) return
    const replacement = this._commit({ ...this._savedData, ...this._draft })
    if ((!nextField && nextAction < 0) || !replacement || replacement === this) return

    await replacement.updateComplete
    if (replacement.isConnected && this.ownerDocument.activeElement === this.ownerDocument.body) {
      const next = nextField ? replacement.renderRoot.querySelector('form')?.elements.namedItem(nextField) :
        wrapper.querySelectorAll(buttons)[nextAction]
      next?.focus({ preventScroll: true })
    }
  }

  _renderOutput(fields, format, values) {
    if (format === undefined) return html`<p>Missing output template. Set it in Settings or add <code>format</code> to the block’s JSON.</p>`
    const markup = interpolate(format, values, fields)
    if (markup === null) return html`<p>A field used in the output template has no value or default.</p>`
    return html`<div class="output" ${ref(element => {
      if (element) setOutput(element, markup)
    })}></div>`
  }

  render() {
    const data = this._savedData
    if (data === null) {
      return html`<p>Invalid form data. Check the JSON in the page source.</p>`
    }

    const schema = this._schema ?? data.schema
    const fields = parseFields(schema)
    const draft = { ...data, ...this._draft }
    const values = Object.fromEntries((fields ?? []).map(({ name, default: fallback }) => [
      name, Object.hasOwn(draft, name) ? draft[name] :
        (legacyFields.has(name) ? this[`_${name}`] : undefined) ?? fallback
    ]))
    const format = this._template ?? data.format ?? this._format
    if (findEditorBlock(this, definition.block)) {
      return html`
        <div class="editor">
          <form @input=${this._updateDraft} @focusout=${this._applyOnBlur} @submit=${event => event.preventDefault()}>
            ${repeat(fields ?? [], field => field.name, ({ name, label, hint, type = 'text' }) => html`
              <label>
                <span>${label ?? name}</span>
                <input
                  name=${name}
                  type=${type}
                  step=${type === 'time' || type === 'datetime-local' ? '1' : nothing}
                  .value=${live(values[name] ?? '')}>
                ${hint ? html`<small>${hint}</small>` : ''}
              </label>
            `)}
            <small>Changes apply when you leave a field. Save the page to keep them.</small>
            ${this._applyError ? html`<p role="alert">Could not apply the values. Make sure that you can edit the page, then try again.</p>` : ''}
          </form>
          <section class="preview" aria-label="Preview">
            <h2>Preview</h2>
            ${fields ? this._renderOutput(fields, format, values) : html`<p>Enter a valid JSON field definition in Settings.</p>`}
          </section>
        </div>
      `
    }

    if (!fields) {
      return schema === undefined
        ? html`<p>Missing form definition. Add <code>schema</code> to the block’s JSON.</p>`
        : html`<p>Invalid form definition. Check the JSON in the page source.</p>`
    }

    return html`
      ${this.parentElement?.matches('.visual-block-preview')
        ? html`<p>This version of the Visual editor does not support editing this form.</p>`
        : ''}
      ${this._renderOutput(fields, format, values)}
    `
  }
}

customElements.define(`block-${definition.block}`, FormRender)
