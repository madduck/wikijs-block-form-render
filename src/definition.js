import form from './form.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }
import { formBody } from './form-data.js'

const defaultSchema = JSON.stringify(form.fields, null, 2)

export const definition = {
  block: 'form-render',
  version: pkg.version,
  name: 'Form render',
  description: 'Shows the saved form values in an HTML template.',
  icon: 'visualy-impaired',
  template: formBody({
    schema: defaultSchema,
    format: form.outputTemplate,
    ...Object.fromEntries(form.fields.map(({ name, default: value }) => [name, value]))
  }),
  // Keep attributes written by version 1.0.0 readable, but outside Wiki.js forms.
  props: [
    ...form.fields.map(field => ({ ...field, type: 'string', internal: true })),
    { name: 'format', type: 'string', internal: true },
    {
      name: 'schema',
      type: 'string',
      label: 'Form definition (JSON)',
      hint: [
        'After inserting the block, enter a JSON array in Settings. Use one object per field.',
        '',
        'Example:',
        '[',
        '  {"name": "title"},',
        '  {',
        '    "name": "due", "type": "date", "label": "Due date",',
        '    "hint": "Choose a date.", "default": "2026-12-04"',
        '  }',
        ']',
        '',
        'Required: "name". Start with a lowercase letter. Use only lowercase letters and digits.',
        'Use each name once. Do not use "schema" or "format".',
        '',
        'Optional:',
        '  "label": the name shown on the form.',
        '  "hint": help text below the field.',
        '  "default": the value to use if no value is saved.',
        '  "type": "text", "date", "time", or "datetime-local". The default type is "text".'
      ].join('\n'),
      required: true,
      default: defaultSchema
    },
    {
      name: 'template',
      type: 'string',
      label: 'Output template',
      hint: `Use ${form.fields.map(({ name }) => `{{${name}}}`).join(', ')} to show field values.`,
      default: form.outputTemplate
    }
  ]
}
