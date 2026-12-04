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

    input, textarea, button {
      min-width: 0;
      font: inherit;
    }

    button {
      justify-self: start;
    }
  `

  _updateDraft({ target: { name, value } }) {
    this._draft = { ...this._draft, [name]: value }
    if (name === 'schema') this._draftFields = parseFields(value) ?? this._draftFields
  }

  async _applyOnBlur({ target, currentTarget: form, relatedTarget }) {
    if (!Object.hasOwn(this._draft ?? {}, target.name)) return

    const values = Object.fromEntries(new FormData(form))
    if (!parseFields(values.schema)) return

    const preview = this.parentElement
    const nextField = relatedTarget?.form === form ? relatedTarget.name : ''
    // Let the browser finish moving focus before Wiki.js replaces the block preview.
    await Promise.resolve()
    if (!this.isConnected) return
    this._applyError = !applyBody(this, definition.block, formBody(values))

    const replacement = preview.firstElementChild
    if (!nextField || !replacement || replacement === this) return
    await replacement.updateComplete
    if (replacement.isConnected && this.ownerDocument.activeElement === this.ownerDocument.body) {
      replacement.shadowRoot.querySelector('form')?.elements.namedItem(nextField)?.focus({ preventScroll: true })
    }
  }

  _renderOutput(fields, { format, ...values }) {
    const markup = interpolate(format, values, fields)
    return html`<div class="output" ${ref(element => {
      if (element) setOutput(element, markup)
    })}></div>`
  }

  render() {
    const data = parseFormData(this.querySelector('pre > code')?.textContent ?? '{}')
    if (data === null) {
      return html`<p>Invalid form data. Check the JSON in the page source.</p>`
    }

    const savedSchema = data.schema ?? defaultSchema
    const savedFields = parseFields(savedSchema)
    const schema = this._draft?.schema ?? savedSchema
    const parsedFields = schema === savedSchema ? savedFields : parseFields(schema)
    const fields = parsedFields ?? this._draftFields ?? savedFields ?? form.fields
    const draft = { ...data, ...this._draft }
    const props = Object.fromEntries(fields.map(({ name, default: fallback }) => [
      name, Object.hasOwn(draft, name) ? draft[name] :
        (legacyFields.has(name) ? this[`_${name}`] : undefined) ?? fallback ?? ''
    ]))
    props.format = draft.format ?? this._format ?? form.outputTemplate
    if (findEditorBlock(this, definition.block)) {
      return html`
        <div class="editor">
          <form @input=${this._updateDraft} @focusout=${this._applyOnBlur} @submit=${event => event.preventDefault()}>
            <details ?open=${!savedFields}>
              <summary>Configure form</summary>
              <label>
                <span>Form definition (JSON)</span>
                <textarea name="schema" rows="8" .value=${live(schema)}></textarea>
              </label>
              ${!parsedFields ? html`<p role="alert">Enter a JSON array with unique field names and supported field properties.</p>` : ''}
            </details>
            ${repeat(fields, field => field.name, ({ name, label, hint, type = 'text' }) => html`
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
            <label>
              <span>Output template</span>
              <textarea name="format" rows="3" .value=${live(props.format)}></textarea>
            </label>
            <small>Changes apply when you leave a field. Save the page to keep them.</small>
            ${this._applyError ? html`<p role="alert">Could not apply the values. Make sure that you can edit the page, then try again.</p>` : ''}
          </form>
          <section class="preview" aria-label="Preview">
            <h2>Preview</h2>
            ${this._renderOutput(fields, props)}
          </section>
        </div>
      `
    }

    if (!parsedFields) {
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
