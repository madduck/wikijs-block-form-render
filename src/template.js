const dateParts = '(?<Y>[0-9]{4,})-(?<m>[0-9]{2})-(?<d>[0-9]{2})'
const timeParts = '(?<H>[0-9]{2}):(?<M>[0-9]{2})(?::(?<S>[0-9]{2})(?:[.][0-9]{1,3})?)?'
const temporalPatterns = new Map([
  ['date', new RegExp(`^${dateParts}$`)],
  ['time', new RegExp(`^${timeParts}$`)],
  ['datetime-local', new RegExp(`^${dateParts}T${timeParts}$`)]
])

export function interpolate(template, values, fields = []) {
  let missing = false
  const markup = template.replace(/\{\{\s*([a-z][a-z0-9]*)\s*(?::([^{}]*?))?\s*\}\}/g, (placeholder, name, format) => {
    if (!Object.hasOwn(values, name)) return placeholder
    const value = values[name]
    if (value === undefined) {
      missing = true
      return ''
    }
    if (format === undefined) return value

    const type = fields.find(field => field.name === name)?.type
    const pattern = temporalPatterns.get(type)
    if (!pattern) return placeholder
    if (value === '') return ''

    // Picker values already contain the chosen local date and time. Do not convert through Date.
    const parts = pattern.exec(value)?.groups
    if (!parts) return placeholder
    if (parts.H !== undefined && parts.S === undefined) parts.S = '00'
    return format.replace(/%([YmdHMS%])/g, (token, key) =>
      key === '%' ? '%' : parts[key] ?? token
    )
  })
  return missing ? null : markup
}

export function setOutput(element, markup) {
  // Sanitise the finished HTML, including markup from field values.
  if (typeof element.setHTML === 'function') {
    element.setHTML(markup)
  } else {
    element.textContent = markup
  }
}
