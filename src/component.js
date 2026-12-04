import { LitElement, css, html } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { definition } from './definition.js'
import { applyBody, findEditorBlock } from './editor.js'
import { formBody, parseFormData } from './form-data.js'
import { interpolate, setOutput } from './template.js'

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

  _updateDraft(event) {
    this._draft = Object.fromEntries(new FormData(event.currentTarget))
  }

  _apply(event) {
    event.preventDefault()
    this._updateDraft(event)
    this._applyError = !applyBody(this, definition.block, formBody(this._draft))
  }

  _renderOutput({ format, ...values }) {
    const markup = interpolate(format, values)
    return html`<div class="output" ${ref(element => {
      if (element) setOutput(element, markup)
    })}></div>`
  }

  render() {
    const data = parseFormData(this.querySelector('pre > code')?.textContent ?? '{}')
    if (data === null) {
      return html`<p>Invalid form data. Check the JSON in the page source.</p>`
    }

    const props = Object.fromEntries(definition.props.map(({ name, default: fallback }) => [
      name, Object.hasOwn(data, name) ? data[name] : this[`_${name}`] ?? fallback
    ]))
    if (findEditorBlock(this, definition.block)) {
      return html`
        <div class="editor">
          <form @input=${this._updateDraft} @submit=${this._apply}>
            ${definition.props.map(({ name, label, hint }) => html`
              <label>
                <span>${label}</span>
                ${name === 'format'
                  ? html`<textarea name=${name} rows="3" .value=${props[name]}></textarea>`
                  : html`<input name=${name} type="text" .value=${props[name]}>`}
                <small>${hint}</small>
              </label>
            `)}
            <button type="submit">Apply to page</button>
            <small>Apply the values, then save the page.</small>
            ${this._applyError ? html`<p role="alert">Could not apply the values. Make sure that you can edit the page, then try again.</p>` : ''}
          </form>
          <section class="preview" aria-label="Preview">
            <h2>Preview</h2>
            ${this._renderOutput(this._draft ?? props)}
          </section>
        </div>
      `
    }

    return html`
      ${this.parentElement?.matches('.visual-block-preview')
        ? html`<p>This version of the Visual editor does not support editing this form.</p>`
        : ''}
      ${this._renderOutput(props)}
    `
  }
}

customElements.define(`block-${definition.block}`, FormRender)
