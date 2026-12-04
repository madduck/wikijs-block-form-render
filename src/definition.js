import form from './form.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }

export const definition = {
  block: 'form-render',
  version: pkg.version,
  name: 'Form render',
  description: 'Shows the saved form values in a text template.',
  icon: 'visualy-impaired',
  template: '',
  props: [
    ...form.fields.map(field => ({ ...field, type: 'string' })),
    {
      name: 'format',
      type: 'string',
      label: 'Output template',
      hint: `Use ${form.fields.map(({ name }) => `{{${name}}}`).join(', ')} to show field values.`,
      default: form.outputTemplate
    }
  ]
}
