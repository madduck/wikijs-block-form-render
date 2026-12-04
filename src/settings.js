const panelSelector = '.w-dialog-panel[role="dialog"]'

export function useTextareas(document, title, props, values) {
  const existing = new Set(document.querySelectorAll(panelSelector))
  const window = document.defaultView
  const observer = new window.MutationObserver(() => {
    for (const panel of document.querySelectorAll(panelSelector)) {
      if (existing.has(panel) || panel.querySelector('.card-header > span:last-child')?.textContent.trim() !== title) {
        continue
      }

      const fields = [...panel.querySelectorAll('.w-input[aria-label]')]
      const inputs = props.map(({ label }) => fields
        .find(field => field.getAttribute('aria-label') === label)
        ?.querySelector('input.w-field-input[type="text"]'))
      if (inputs.some(input => !input)) continue

      observer.disconnect()
      window.clearTimeout(timeout)
      for (const [index, input] of inputs.entries()) {
        const { name, label } = props[index]
        const textarea = document.createElement('textarea')
        textarea.className = input.className
        textarea.value = input.getAttribute('value') ?? (input.disabled || input.readOnly ? input.value : values[name])
        textarea.rows = 8
        textarea.spellcheck = false
        textarea.disabled = input.disabled
        textarea.readOnly = input.readOnly
        textarea.style.resize = 'vertical'
        textarea.setAttribute('aria-label', label)
        for (const attribute of ['id', 'placeholder', 'aria-describedby', 'aria-invalid', 'aria-required']) {
          if (input.hasAttribute(attribute)) textarea.setAttribute(attribute, input.getAttribute(attribute))
        }

        const focused = document.activeElement === input
        input.removeAttribute('id')
        // Keep Wiki.js's input listener, but use a type that preserves line breaks.
        input.type = 'hidden'
        input.value = textarea.value
        input.parentElement.classList.add('w-field-well--multiline')
        input.after(textarea)
        textarea.addEventListener('input', () => {
          input.value = textarea.value
          input.dispatchEvent(new window.Event('input', { bubbles: true }))
        })
        if (focused) textarea.focus()
      }
      return
    }
  })
  const timeout = window.setTimeout(() => observer.disconnect(), 10_000)
  observer.observe(document.body, { childList: true, subtree: true })
}
