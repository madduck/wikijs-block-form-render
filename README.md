# Form render block for Wiki.js 3.x

In the visual editor, open the block’s **Settings** dialog to fill in the form.
When you save the page, Wiki.js saves the values with the block. In view mode,
the block puts those values into a text template.

## Build and upload

Use Node.js 22 or later. Run these commands from this directory:

```sh
npm ci --include=dev
npm run build
npm test
```

The build creates `dist/block-form-render.wkblock`. It bundles Lit with the
block, so the Wiki.js server does not need to install npm packages.

1. Open the **Blocks** section in Wiki.js administration.
2. Import `dist/block-form-render.wkblock` and enable **Form render** if needed.
3. Edit a page in the visual editor and insert **Form render**.
4. Open **Settings** on the block. Set **Heading**, **Summary** and, if needed,
   **Output template**.
5. Save the page and open it in view mode. Check that the output shows the saved
   values.

If the block appears in the editor but renders nothing on the page, check the
browser’s network and console panels for `block-form-render.js`. Wiki.js must
load that file to activate `<block-form-render>`. The package cannot load
itself.

## Change the form and output

Edit `src/form.json` to change which fields appear in **Settings**. Each field
is a text input with a `name`, `label`, `hint` and `default`. Give each field a
unique name made of lowercase letters and digits, starting with a letter. Use
names specific to the form. Do not use HTML attribute names, names that start
with `on`, or the reserved name `format`. Rebuild and reimport the package after
you change the form. Keep the names of existing fields to preserve their saved
values.

Set `outputTemplate` in `src/form.json` to change the default output template.
To change it for one block instance, edit **Output template** in **Settings**.
Insert a field value with `{{name}}`, where `name` matches the field name. For
example, `{{heading}}: {{summary}}` displays the two values on one line.

The block preserves line breaks and leaves unknown placeholders visible. It
displays the template and field values as text, not HTML or JavaScript.
