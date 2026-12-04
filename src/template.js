export function interpolate(template, values) {
  return template.replace(/\{\{\s*([a-z][a-z0-9]*)\s*\}\}/g, (placeholder, name) =>
    Object.hasOwn(values, name) ? values[name] : placeholder
  )
}

export function setOutput(element, markup) {
  // Sanitise the finished HTML, including markup from field values.
  if (typeof element.setHTML === 'function') {
    element.setHTML(markup)
  } else {
    element.textContent = markup
  }
}
