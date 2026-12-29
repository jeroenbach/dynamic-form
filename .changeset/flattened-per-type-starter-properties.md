---
'@bach.software/vue-dynamic-form-starter': minor
---

Writing a `password`, `checkbox`, `number`, or `file` field's extras no longer means wrapping them in a nested bag whose only job was grouping by type, something the engine's new per-type narrowing (see the `@bach.software/vue-dynamic-form` release) now does for you structurally. `password.showStrengthBar` becomes `showStrengthBar` directly on the field; `checkbox.falseAsUndefined` becomes `falseAsUndefined`; `number.min`/`max`/`step` become `min`/`max`/`step`; `file.accept` becomes `accept`. Each one still only type-checks on its own field type, so setting `showStrengthBar` on a `text` field is a compile error instead of being silently ignored.

- **Breaking literal shape.** Update every existing metadata literal that still writes the nested form (`password: { showStrengthBar: true }`, `checkbox: { falseAsUndefined: true }`, `number: { min, max, step }`, `file: { accept }`) to the flattened form shown above. The `array`, `choicePicker`, `date`, and `wizardSummary` properties are unchanged: each of those groups a genuinely multi-part setting, not a type-only bag, so they stay nested exactly as before.
- **`extendMetadata` gains a fifth generic**, `ExtraTypeProperties`, mirroring the core `withFieldProps()` map: declare your own per-type properties on top of the built-in ones (`extendMetadata<..., ..., ..., ..., { password: { confirmLabel?: string } }>()`). On a collision your declaration replaces that type's whole built-in entry, the same key-level-replacement rule `extendMetadata` already applies to its other three bags: re-list every built-in property of a type you redeclare, or it is gone for that type.

No visual or runtime behaviour changes: this is a mechanical reorganization of the metadata shape, driven by the engine's new per-type narrowing.
