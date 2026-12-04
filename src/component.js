import { LitElement, css, html } from 'lit'
import { definition } from './definition.js'
import { renderText } from './template.js'

class FormRender extends LitElement {
  static definition = definition

  static properties = Object.fromEntries(definition.props.map(({ name }) => [
    `_${name}`, { attribute: name, type: String }
  ]))

  static styles = css`
    :host {
      display: block;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  `

  render() {
    const props = Object.fromEntries(definition.props.map(({ name, default: fallback }) => [
      name, this[`_${name}`] ?? fallback
    ]))
    const { format, ...values } = props
    return html`<div>${renderText(format, values)}</div>`
  }
}

customElements.define(`block-${definition.block}`, FormRender)
