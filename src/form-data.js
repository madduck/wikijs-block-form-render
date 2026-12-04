export function parseFormData(source) {
  try {
    const data = JSON.parse(source)
    if (data && typeof data === 'object' && !Array.isArray(data) &&
      Object.values(data).every(value => typeof value === 'string')) {
      return data
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }
  return null
}

export function formBody(data) {
  // JSON encodes line breaks in values, so no value can close the Markdown fence.
  return '```json\n' + JSON.stringify(data, null, 2) + '\n```'
}
