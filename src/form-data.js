function readJson(source) {
  try {
    return JSON.parse(source)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    return null
  }
}

export function parseFormData(source) {
  const data = readJson(source)
  return data && typeof data === 'object' && !Array.isArray(data) &&
    Object.values(data).every(value => typeof value === 'string') ? data : null
}

const fieldTypes = new Set(['text', 'date', 'time', 'datetime-local'])

export function parseFields(source) {
  const fields = readJson(source)
  if (!Array.isArray(fields)) return null

  const names = new Set(['schema', 'format'])
  for (const field of fields) {
    if (!field || typeof field.name !== 'string' || !/^[a-z][a-z0-9]*$/.test(field.name) ||
      names.has(field.name) || (field.type !== undefined && !fieldTypes.has(field.type)) ||
      ['label', 'hint', 'default'].some(key => field[key] !== undefined && typeof field[key] !== 'string')) {
      return null
    }
    names.add(field.name)
  }
  return fields
}

export function encodeSetting(value) {
  // Quote the value as JSON first so this also preserves empty strings and lone surrogates.
  return 'fr1:' + encodeURIComponent(JSON.stringify(value)).replaceAll("'", '%27')
}

export function decodeSetting(value) {
  if (!value?.startsWith('fr1:')) return value
  try {
    const decoded = readJson(decodeURIComponent(value.slice(4)))
    return typeof decoded === 'string' ? decoded : value
  } catch (error) {
    if (!(error instanceof URIError)) throw error
    return value
  }
}

export function formBody(data) {
  // JSON encodes line breaks in values, so no value can close the Markdown fence.
  return '```json\n' + JSON.stringify(data, null, 2) + '\n```'
}
