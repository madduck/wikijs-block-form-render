const panelSelector = '.w-dialog-panel[role="dialog"]'

export function observeSettings(document, { block, props }) {
  const fields = props.filter(prop => !prop.internal)
  const { Element, Event, MutationObserver } = document.defaultView

  function adaptPanel(panel) {
    const controls = [...panel.querySelectorAll('.w-input[aria-label]')]
    const inputs = fields.map(({ label }) => controls
      .find(control => control.getAttribute('aria-label') === label)
      ?.querySelector('input.w-field-input[type="text"]'))
    // Match both Form Render fields, not the dialog title, which Wiki.js translates.
    if (inputs.some(input => !input) || !document.querySelector(`.visual-block-preview > block-${block}`)) return

    for (const [index, input] of inputs.entries()) {
      const textarea = document.createElement('textarea')
      textarea.className = input.className
      // Vue sets the value attribute, which still has the newlines stripped by input.value.
      textarea.value = input.defaultValue
      textarea.rows = 8
      textarea.spellcheck = false
      textarea.disabled = input.disabled
      textarea.readOnly = input.readOnly
      textarea.style.resize = 'vertical'
      textarea.setAttribute('aria-label', fields[index].label)
      for (const attribute of ['id', 'placeholder', 'aria-describedby', 'aria-invalid', 'aria-required']) {
        if (input.hasAttribute(attribute)) textarea.setAttribute(attribute, input.getAttribute(attribute))
      }

      // Wiki.js renders the hint as plain text with collapsed whitespace.
      const help = document.getElementById(input.getAttribute('aria-describedby'))
      if (help?.classList.contains('w-field-help')) help.style.whiteSpace = 'pre-wrap'

      const focused = document.activeElement === input
      input.removeAttribute('id')
      // Keep Wiki.js's input listener, but use a type that preserves line breaks.
      input.type = 'hidden'
      input.value = textarea.value
      input.parentElement.classList.add('w-field-well--multiline')
      input.after(textarea)
      textarea.addEventListener('input', () => {
        input.value = textarea.value
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })
      if (focused) textarea.focus()
    }
  }

  const observer = new MutationObserver(records => {
    const panels = new Set()
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (!(node instanceof Element) || !node.isConnected) continue
        const panel = node.closest(panelSelector)
        if (panel) panels.add(panel)
        for (const child of node.querySelectorAll(panelSelector)) panels.add(child)
      }
    }
    for (const panel of panels) adaptPanel(panel)
  })
  observer.observe(document.body, { childList: true, subtree: true })
  for (const panel of document.querySelectorAll(panelSelector)) adaptPanel(panel)
}
