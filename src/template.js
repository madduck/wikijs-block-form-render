export function renderText(template, values) {
  return template.replace(/\{\{\s*([a-z][a-z0-9]*)\s*\}\}/g, (placeholder, name) =>
    Object.hasOwn(values, name) ? values[name] : placeholder
  )
}
