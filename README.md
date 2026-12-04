# Form render block for Wiki.js 3.x

Fill in the form directly on the Visual editor canvas. The preview on the right
updates as you type. The block applies a change when you leave the field. In
view mode, the block puts the saved values into an HTML template.

## Build and upload

Use Node.js 22 or later. Run these commands from this directory:

```sh
npm ci --include=dev
npm run build
npm test
```

The build creates `dist/block-form-render.wkblock`. It bundles Lit with the
block, so the Wiki.js server does not need to install npm packages.

1. Open **Content Blocks** in Wiki.js administration.
2. Select **Install Block…** and upload `dist/block-form-render.wkblock`.
3. Edit a page in the Visual editor and insert **Form render** with its default
   settings.
4. Fill in the form inside the block.
5. Leave the last field, then save the page and check the output in view mode.

A new block stores its initial field values in its Markdown JSON body. The field
definition and output template are block properties. A body with only `{}`
supplies no field values. It shows an error if the output needs a value that the
field definition does not supply as a default.

Leaving a field only updates the editor document. It does not save the page to
the server.

## Change the form and output

Select **Settings** in the block header to open Wiki.js’s built-in properties
dialog. Both **Form definition (JSON)** and **Output template** accept multiple
lines. Edit **Form definition (JSON)** to change which fields appear on the
canvas. Enter a JSON array of fields. For example:

```json
[
  {
    "name": "heading",
    "type": "text",
    "label": "Heading",
    "default": "Page details"
  },
  { "name": "summary", "label": "Summary", "hint": "Short description." },
  {
    "name": "date",
    "type": "datetime-local",
    "label": "Date and time",
    "default": "2026-12-04T09:30"
  }
]
```

Only `name` is required. Give each field a unique name made of lowercase letters
and digits, starting with a letter. `schema` and `format` are reserved. The
default type is `text`. Write `label`, `hint` and `default` as JSON strings. A
field uses its default when the block has no saved value for that name. If the
template uses a field with no saved value and no default, the block shows an
error. To leave a field blank on purpose, save an empty string. Keep a field’s
name to keep its value.

In the same dialog, edit **Output template** to change what the block displays.
Insert a field value with `{{name}}`, where `name` matches the field name. For
example, `<h2>{{heading}}</h2><p>{{summary}}</p>` displays a heading and a
paragraph. The block leaves unknown placeholders visible. Select **Apply** to
update the block. Save the page to keep the new properties.

Change the definition and template in the Visual editor’s **Settings** dialog.
Do not edit them in the block picker or the Markdown editor’s properties dialog.
The block saves them as encoded Markdown attributes to preserve quotes and line
breaks. The Visual editor’s **Settings** dialog shows the readable text. You can
still edit the field values directly in the Markdown JSON body.

If an older block stores `schema` and `format` in its JSON body, the block
continues to read them. To move them to block properties, open **Settings** in
the Visual editor, select **Apply**, and save the page.

Use `date`, `time` or `datetime-local` for the browser’s date and time pickers.
Write defaults such as `2026-12-04`, `09:30` or `2026-12-04T09:30`,
respectively. A placeholder such as `{{date:%H:%M}}` displays `09:30` from the
example above. Use `%Y`, `%m` and `%d` for year, month and day. Use `%H`, `%M`
and `%S` for hours (24-hour clock), minutes and seconds. Use `%%` for a literal
percent sign. The block formats the selected value without time zone conversion.
An empty picker displays nothing.

Both the template and field values can contain HTML. The browser removes unsafe
markup, such as scripts and event handlers, before it displays the result. If
the browser does not support `Element.setHTML()`, the block shows the result as
text.

## Editor compatibility

This package needs no changes to Wiki.js. It uses an internal ProseMirror link
to update the block from the Visual editor. That link matches the `scarlett`
checkout at `165912b3`, with ProseMirror View 1.42.9. A Wiki.js update can
change the link. If the editor shows a compatibility message instead of the
form, the block leaves the saved values unchanged.

If the block shows neither a form nor a compatibility message, look for
`block-form-render.js` in the browser’s network and console panels. Wiki.js must
load that file to activate `<block-form-render>`. The package cannot load
itself.
