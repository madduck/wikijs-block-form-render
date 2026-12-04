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
      hint: 'Edit the JSON array in Settings after inserting the block.',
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
