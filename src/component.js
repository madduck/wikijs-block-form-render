import { LitElement, css, html } from 'lit'
import { definition } from './definition.js'
import { applyBody, findEditorBlock } from './editor.js'
import { formBody, parseFormData } from './form-data.js'
import { renderText } from './template.js'

class FormRender extends LitElement {
  static definition = definition

  static properties = {
    ...Object.fromEntries(definition.props.map(({ name }) => [
      `_${name}`, { attribute: name, type: String }
    ])),
    _applyError: { state: true }
  }

  static styles = css`
    :host {
      display: block;
    }

    .output {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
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
      font: inherit;
    }

    button {
      justify-self: start;
    }
  `

  _apply(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    this._applyError = !applyBody(this, definition.block, formBody(values))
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
        <form @submit=${this._apply}>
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
      `
    }

    const { format, ...values } = props
    return html`
      ${this.parentElement?.matches('.visual-block-preview')
        ? html`<p>This version of the Visual editor does not support editing this form.</p>`
        : ''}
      <div class="output">${renderText(format, values)}</div>
    `
  }
}

customElements.define(`block-${definition.block}`, FormRender)
