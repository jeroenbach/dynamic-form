---
id: ST-03
type: story
feature: FEAT-017
status: done
approved_by: "auto (delegated by feature approval)"
pr: ""
---

# Story: Starter per-type bag migration

## Functional
### User story
As a template author using the starter catalogue (or extending it via `extendMetadata`), I want the starter's existing per-type bags (`password`, `checkbox`, `number`, `file`) to move onto the new per-type mechanism and flatten onto the field, so that writing `password.showStrengthBar` becomes writing `showStrengthBar` directly on a password field, with the type system (not a nested bag) now doing the per-type grouping, and `extendMetadata` keeps merging my own per-type declarations with the built-in ones.

### Acceptance criteria

1. Given the starter's `password` field type, When I write `showStrengthBar: true` directly on a `password`-typed field (no `password: {...}` wrapper), Then it type-checks and is offered only on `password`-typed fields; writing `showStrengthBar` on a `text` field is a compile error.
2. Given the starter's `checkbox` field type, When I write `falseAsUndefined: true` directly on a `checkbox`-typed field, Then it type-checks and is offered only on `checkbox`-typed fields, matching AC1's pattern.
3. Given the starter's `number` field type, When I write `min`/`max`/`step` directly on a `number`-typed field, Then they type-check and are offered only on `number`-typed fields.
4. Given the starter's `file` field type, When I write `accept` directly on a `file`-typed field, Then it type-checks and is offered only on `file`-typed fields.
5. Given the starter's multi-part bags (`array`, `choicePicker`, `wizardSummary`), When I write metadata using them, Then they stay nested exactly as today (per OQ3: a bag grouping a genuinely multi-part setting is not flattened), with no behavior or shape change from this story.
6. Given the starter's `date` field type's existing `date: { min, max }` bag, When this story migrates the type-only bags, Then `date` is left as-is (it is not in the OQ3 flatten list: `password`, `checkbox`, `number`, `file`); confirm this in the implementation and do not flatten it incidentally.
7. Given `extendMetadata<ExtraValueTypes, ExtraFieldProperties, ExtraSlotProperties, ExtraSettingsProperties>()`, When a consumer declares their own `.withFieldProps()` map on top of the starter's, Then `extendMetadata`'s merge logic performs a per-type-key merge for the new per-type parameter (consumer's declared type keys replace the built-in bag for that key, matching the existing four-bag `Omit<Starter, keyof Extra> & Extra` merge style), alongside its existing whole-bag merge for `ExtraFieldProperties`/`ExtraValueTypes`/`ExtraSlotProperties`/`ExtraSettingsProperties`.
8. Given a consumer who redeclares one built-in type's per-type props (e.g. adding one new prop to `password`) through `extendMetadata`, When they do not also re-list `showStrengthBar`, Then `showStrengthBar` is gone from that type's offered properties (key-level replacement, not a deep merge, consistent with the existing four-bag behavior; adversarial finding 8), and this is documented so a consumer does not silently lose a built-in per-type prop.
9. Given `packages/starter/src/metadata.ts`'s actual shipped data (the runtime shape consumers get at runtime), When this migration lands, Then the rendered output of every existing starter demo/story/test using `password`, `checkbox`, `number`, or `file` fields is unchanged (pure type-level reorganization plus the mechanical data move from nested bag to flattened keys; no visual or runtime behavior change, per the feature's explicit out-of-scope item).
10. Given the existing starter test suite and docs/storybook examples that author `password: { showStrengthBar: true }`, `checkbox: { falseAsUndefined: true }`, `number: { min, max, step }`, or `file: { accept: ... }` literals, When this story lands, Then every one of those literals is updated to the flattened form and continues to type-check and pass its existing tests.

### Edge cases
- A field that is neither `password`, `checkbox`, `number`, nor `file` must not offer any of the four flattened properties (the per-type mechanism, not a shared bag, is what confines them now).
- `extendMetadata` called with no `.withFieldProps()` override at all must still expose every built-in flattened property on its matching type, unchanged from before this story (the default/no-override path).

### Out of scope
- Any new starter field type or visual/runtime behavior change: this is a pure type-level reorganization of `packages/starter/src/metadata.ts`'s declaration, per the feature's explicit out-of-scope scope item.
- Facet narrowing (OQ4, deferred).
- The `date` bag, and any multi-part bag (`array`, `choicePicker`, `wizardSummary`): not touched by this story (AC5/AC6).

## Design reference
None. Per the feature spec, this feature has no visual/UI surface; no prototype.html exists for FEAT-017. This story's rendered output is explicitly unchanged (AC9), so no screenshot is required for this story.

## Architecture reference
Builds Seam C from the feature architecture, depends on ST-02 (Seam B; the `.withFieldProps()` mechanism and `MetadataConfiguration.typeProperties`):

- `packages/starter/src/metadata.ts`: move `StarterFieldProperties`'s `password`, `checkbox`, `number`, and `file` bags' contents onto `starterMetadata`'s `.withFieldProps()` call, keyed by type name (`password: { showStrengthBar?: boolean }`, `checkbox: { falseAsUndefined?: boolean }`, `number: { min?: number, max?: number, step?: number }`, `file: { accept?: string }`), per OQ3's decided migration style. `array`, `choicePicker`, `wizardSummary`, and `date` stay exactly where they are today, nested inside `StarterFieldProperties` (they group a genuinely multi-part setting, not a type-only bag; `date` was not named in OQ3's flatten list and must not be touched incidentally, per AC6).
- `extendMetadata<ExtraValueTypes, ExtraFieldProperties, ExtraSlotProperties, ExtraSettingsProperties>()` in the same file: gains a fifth type parameter (or equivalent) for the consumer's own per-type map, merged against the starter's built-in `.withFieldProps()` map with the same per-key `Omit<Built-in, keyof Extra> & Extra` replacement style already used for the other four bags (adversarial finding 8: key-level replacement, not deep merge).
- Every existing consumer of the flattened properties inside the starter package itself (components reading `field.password?.showStrengthBar` etc., if any; mechanical `field.showStrengthBar` reads after the move) and every existing test/story/docs-example literal using the nested bag form need updating to the flattened form (AC10). Search for `.password?.`, `.checkbox?.`, `.number?.`, `.file?.` reads across `packages/starter/src/` before starting, since the runtime data shape itself changes shape (nested bag → flattened keys) even though no behavior changes.
- Documentation: `docs/reference/starter-field-properties.md`, `docs/reference/starter-field-types.md`, `docs/reference/starter-extend-metadata.md`, and `docs/guide/extending-starter.md` (the feature's Documentation impact row "Starter per-type reorg"), reflecting the per-type key move and `extendMetadata`'s new per-type parameter, including the key-level-replacement caveat from AC8/adversarial finding 8.
- `specs/components.md`: no entry needed for `packages/core`'s exported surface (unchanged by this story); the starter package is not separately inventoried in `specs/components.md` today (it only tracks `@bach.software/vue-dynamic-form`'s surface per its own header), so no update there either. Confirm this assumption holds at implementation time; if the starter's public surface later needs tracking, flag it rather than silently expanding `specs/components.md`'s scope.

Dependencies: depends on ST-02. This is the last story in the feature; no story depends on it.

Release bookkeeping: this story opens the starter-package changeset (`packages/starter`, minor bump per OQ3/OQ5), separate from the core-package changeset ST-01/ST-02 share, since `packages/starter` is a distinct published package. Lead with the authoring-DX business purpose (per-type grouping is now structural, not a nested bag) and call out the breaking literal shape (`password.showStrengthBar` → `showStrengthBar`) for consumers migrating, per the feature's "Backwards compatibility and release impact" section.

## QA plan

This story is a type-level reorganization plus a mechanical runtime-data-shape move (nested bag → flattened keys), with an explicit no-visual-change constraint (AC9). No UI states policy applies (no design reference, no prototype). The plan below is almost entirely compile-time (`expectTypeOf`/`@ts-expect-error`) tests plus literal updates to the existing runtime regression suite, which must keep passing unchanged.

### Test environment and conventions used

- Type-level tests follow the existing `packages/starter/src/__tests__/metadata.golden.ts` + `metadata.test.ts` pattern: an independently-written "golden" interface the real type is checked against key-by-key (`KeyByKeyEquality`/`AllTrue`), plus `expectTypeOf`/`@ts-expect-error` for individual shape assertions. New per-type assertions extend this pair of files rather than introducing a new file, since they test the same carrier (`starterMetadata`) and the same `extendMetadata` helper.
- Runtime/logic tests follow the existing `*.logic.test.ts` / `*.test.ts` / `*.analytics.test.ts` naming and the `mountInForm` fixture helper; no new test file is needed for AC9's regression guard, only literal updates inside the existing files.
- No `TZ` pinning, container, or new env var is needed: nothing date/number-formatting related is touched beyond what the existing `number`/`date` tests already cover.

### Acceptance-criteria -> test mapping

| AC | Test | Kind |
| --- | --- | --- |
| AC1 (password flattens, wrong-type is a compile error) | `metadata.test.ts`: `'flattens showStrengthBar directly onto a password field'` (positive `expectTypeOf`/literal) + `'rejects showStrengthBar on a text field'` (`@ts-expect-error`) | type |
| AC2 (checkbox flattens) | `metadata.test.ts`: `'flattens falseAsUndefined directly onto a checkbox field'` + `@ts-expect-error` on a different type | type |
| AC3 (number flattens) | `metadata.test.ts`: `'flattens min/max/step directly onto a number field'` + `@ts-expect-error` on a different type | type |
| AC4 (file flattens) | `metadata.test.ts`: `'flattens accept directly onto a file field'` + `@ts-expect-error` on a different type | type |
| AC5 (multi-part bags stay nested, no shape change) | `metadata.golden.ts`/`metadata.test.ts`: keep `array`, `choicePicker`, `wizardSummary` in `GoldenFieldProperties` unchanged; existing golden equality test (`'keeps the exact set and types of the extended properties'`) already fails if one of these is accidentally moved | type (regression) |
| AC6 (`date` bag left untouched, not flattened incidentally) | `metadata.test.ts`: new `'keeps the date bag nested and untouched'` — `StarterFieldProperties['date']` unchanged golden-equal, and `'date' extends keyof typeof starterMetadata['typeProperties'] ? true : false` is `false` | type |
| AC7 (`extendMetadata` per-type-key merge, consumer wins) | `metadata.test.ts`, new `describe` under `extendMetadata`: `'when the consumer adds their own per-type property to a built-in type'` — declares a per-type map adding one prop to `password` (whichever API ST-02/this story ships: 5th generic or chained `.withFieldProps()` — see Review nit below), asserts the new prop is offered | type |
| AC8 (key-level replacement, not deep merge; must be documented) | `metadata.test.ts`, same `describe`: `'replaces the whole built-in bag for that type, not a deep merge'` — same consumer declaration, without re-listing `showStrengthBar`; assert `showStrengthBar` is gone (`@ts-expect-error` writing it) | type |
| | `metadata.test.ts`, same `describe`: `'leaves every other built-in type's per-type properties unchanged'` — golden equality with the redefined type skipped, mirroring the existing `'when the consumer redefines a built-in key'` block | type |
| | Manual: confirm `docs/reference/starter-extend-metadata.md`'s existing "Collision semantics" section states the per-type caveat (natural home, already documents the whole-bag case) | manual doc check |
| AC9 (no rendered-output/behavior change) | Full existing logic/analytics regression suite below, run with only literal-shape edits, same assertions | component/logic (regression) |
| AC10 (every existing nested-bag literal updated, keeps type-checking and passing) | Enumerated literal-migration list below | mechanical + regression |
| Edge case: non-matching type never offers any of the four flattened props | `metadata.test.ts`: `'does not offer any flattened per-type property on an unrelated type'` — one `@ts-expect-error` per flattened prop on a `heading` field | type |
| Edge case: `extendMetadata` with no `.withFieldProps()` override still exposes every built-in flattened prop | `metadata.test.ts`, extend `'is equivalent to the built-in catalogue without generics, across all four generics'` (or a sibling test) with a golden-equality check of `Ext['typeProperties']` against the new `GoldenTypeProperties` | type |

### New fixtures / golden types needed

- `metadata.golden.ts`: remove `password`, `checkbox`, `number`, `file` from `GoldenFieldProperties` (they move off `StarterFieldProperties`); add a new independently-written `GoldenTypeProperties` interface mirroring `typeProperties`: `{ password: { showStrengthBar?: boolean }, checkbox: { falseAsUndefined?: boolean }, number: { min?: number, max?: number, step?: number }, file: { accept?: string } }`. `date` stays in `GoldenFieldProperties`, untouched (AC6).
- `metadata.test.ts`: add a golden-equality test for `(typeof starterMetadata)['typeProperties']` against `GoldenTypeProperties`, mirroring the existing `extendedProperties` check.
- No new runtime fixture helper needed; `fixtures/metadata.ts`'s existing `passwordMetadata` and `fileMetadata` are mechanically flattened (see below), `mountInForm` is reused unchanged.

### Literal migration list (AC10), mechanical, must keep passing unchanged

Runtime/test code (covered by `pnpm run ci:test` and `ci:typecheck`):
- `packages/starter/src/StarterFormTemplate.vue`: the five reads (`password?.showStrengthBar`, `number?.min/max/step` x2, `checkbox?.falseAsUndefined`, `file?.accept`) become flat reads (`s.fieldMetadata.showStrengthBar`, etc.). Not test code, but drives every assertion below.
- `packages/starter/src/__tests__/fixtures/metadata.ts`: flatten `passwordMetadata` and `fileMetadata`.
- `packages/starter/src/__tests__/StarterFormTemplate.password.logic.test.ts` (2 literals), `StarterFormTemplate.checkbox.logic.test.ts` (1 literal), `StarterFormTemplate.textModes.test.ts` (2 literals), `StarterFormTemplate.textModes.validation.test.ts` (1 literal), `StarterFormTemplate.analytics.test.ts` (1 literal), `metadata.test.ts` (1 literal, the `file:` one at the existing "compiles a file field" test): flatten each nested-bag literal; keep every existing assertion identical (this is the AC9 regression guard).
- `StarterFormTemplate.readonly.logic.test.ts` (1 literal): this one is not a pure rename — it nests `{ ...numberMetadata, suffix: undefined }` *inside* the `number` bag today to copy `suffix` while clearing it. Needs a deliberate rewrite, not a mechanical find/replace; flagged explicitly so it is not missed or miss-translated.
- Test titles that spell out the old dotted path (e.g. `'forwards number.min/max/step onto the plain-branch input'`, `'shows no strength bar when password.showStrengthBar is omitted'`) should be reworded to match the flattened property names, since the properties are no longer nested; this is a wording cleanup alongside the literal change, not a new assertion.
- `metadata.test.ts`'s existing `'when the consumer redefines one of the new HTML5 mode keys'` block (`extendMetadata<{ number: { raw: string } }>()`) redefines the `number` *value type* (`StarterValueTypes['number']`), not `typeProperties['number']`; it is unaffected by this story and must keep passing as-is. Worth a one-line comment at that test confirming the two `number` keys (value type vs. per-type props) are independent, since they are easy to conflate.

Covered by `pnpm run ci:typecheck` (storybook is in the workspace typecheck rollup):
- `playgrounds/storybook/stories/StarterForm.examples.ts`: 5 nested-bag literals (`password` x2, `number` x2, `file` x1) to flatten.

**Not covered by any automated gate** (docs/.vitepress sits outside the pnpm workspace; `pnpm run ci` / `ci:typecheck` do not run docs' own `vue-tsc`, and `pnpm docs:test` is scoped to pure framework-free `.ts` modules only, confirmed against the Testing section and `docs/package.json`):
- `docs/.vitepress/theme/components/FormExampleClientOnboardingPlanner.vue` (1), `FormExamplePackSwitch.vue` (3), `FormExampleValidationPassword.vue` (1), `FormExampleValidationConfirmPassword.vue` (2). These must be updated and then checked manually (see Manual verification below); this is a pre-existing gap in the project's gate list, not introduced by this story, but it means AC9/AC10 are only machine-verified for the storybook + package-test literals, not the docs ones.
- `docs/reference/starter-field-types.md` and `docs/examples/validation.md`: prose/snippet update only, no runtime effect; verify by reading for leftover `password: {`/`checkbox: {`/`number: {`/`file: {` code fences.

### Stack-specific regression class: render-count stability

The vue pack's reactivity/render-count trouble spot applies here because `StarterFormTemplate.vue`'s five reads move from a nested-object dependency (`fieldMetadata.number`) to flatter individual-key dependencies (`fieldMetadata.min`, `.max`, `.step`). This is a finer-grained dependency, not expected to add renders, but `StarterFormTemplate.analytics.test.ts` (the project's existing render-count regression test, using the `analytics` setting's `data-testid="<path>-analytics-render-count"` hooks) must be rerun and must show the same counts as before the literal migration. This is the concrete test that catches a reactivity regression here, not a user noticing an extra re-render later.

### Coverage

No new runtime branch is introduced: `StarterFormTemplate.vue`'s reads stay the same shape of optional chaining, one level shallower; `extendMetadata`'s merge body gains one more per-key merge line, exercised by the new AC7/AC8 type tests plus the `describe('at runtime')` empty-stub assertions below. Statement/branch coverage should not drop. Nothing is knowingly left uncovered. `@ts-expect-error` compile checks are enforced by `pnpm run ci:typecheck`, not counted by coverage, same as the rest of `metadata.test.ts` today.

Runtime empty-stub parity: extend the existing `describe('at runtime')` block in `metadata.test.ts` with `expect(extendMetadata().typeProperties).toEqual(defineMetadata().typeProperties)`, mirroring the existing `fieldTypes` stub-parity assertion, so the new field on the carrier is confirmed to default to the same empty shape at runtime.

### Regression risk

- Touches: `StarterFormTemplate.vue` (the five flattened reads), `packages/starter/src/metadata.ts` (`StarterFieldProperties`, `extendMetadata`).
- Within this feature: depends on ST-02 (`MetadataConfiguration.typeProperties` / `.withFieldProps()` must exist first); no later story depends on ST-03 (last story in the feature).
- Within the starter package: `StarterFormTemplate.readonly.logic.test.ts` reads several of these flattened properties under the readonly-cascade logic (an adjacent, already-shipped feature); rerun it in full, not just the one touched literal, since the readonly cascade composes with `number`/`date` bound hints.
- Guard: run the full starter suite (`cd packages/starter && npx vitest run`), not only the touched files, before closing this story; `StarterFormTemplate.languagePack.logic.test.ts` uses `passwordMetadata` as a fixture (not the bag itself) and should pass unchanged once the fixture is flattened.

### Manual verification checklist

- `pnpm storybook`: open the password, number, and file example stories; confirm the strength bar, native min/max/step, and accept filter render identically to before.
- `pnpm docs:dev`: visit the client-onboarding-planner, pack-switch, and both validation-password examples; confirm the password strength bar, checkbox false-as-undefined toggle, and file accept filter all still behave as before the literal migration (these are the demos no automated gate type-checks, see above).
- Manually run `pnpm --prefix docs typecheck` and `pnpm docs:build` (neither is part of `pnpm run ci`) to catch any missed nested-bag literal under `docs/.vitepress/theme/components/*.vue`.
- Read `docs/reference/starter-field-properties.md`, `starter-field-types.md`, `starter-extend-metadata.md`, and `docs/guide/extending-starter.md`: confirm the per-type key move is documented, and that AC8's key-level-replacement caveat is stated (natural home: `starter-extend-metadata.md`'s existing "Collision semantics" section, which already documents the whole-bag case and only needs the per-type case added alongside it).
- No design reference, prototype, or Playwright screenshot is required: AC9 explicitly rules out any visual change for this story.

## Review

Lite review (blockers only), fresh pass against the story's acceptance criteria, the approved feature design/architecture, and ST-02's dependency.

1. Every acceptance criterion is testable and mapped. Confirmed: all 10 ACs and both edge cases have a concrete test or manual-check entry in the QA plan above (table). No criterion needed a rewrite.
2. Consistency with the approved feature design and architecture. Confirmed: the flatten/keep-nested split (password/checkbox/number/file flatten; array/choicePicker/wizardSummary/date stay nested) matches OQ3's DECIDED entry and the Architecture reference's Seam C description exactly. AC9's no-runtime-change constraint matches the feature's explicit out-of-scope item. No contradiction with any `DECIDED` entry found.
3. Dependencies on other stories are explicit. Confirmed: the story spec states "depends on ST-02" three times (Architecture reference intro, Dependencies line, and the feature's Stories list), and ST-02's own spec is the source of the `withFieldProps`/`typeProperties` mechanism this story builds on. Verified in code that neither ST-01's union members nor ST-02's `withFieldProps`/`typeProperties` exist yet in `packages/core/src/types/` (grep found zero implementation hits, only spec/research references), consistent with all three stories currently sitting at the pre-implementation QA phase in dependency order.

Findings:

- (nit) AC7's wording ("declares their own `.withFieldProps()` map") reads as if `extendMetadata()` chains `.withFieldProps()` directly, but the Architecture reference leaves `extendMetadata`'s exact per-type API open ("a fifth type parameter or equivalent"). Not a blocker: the QA plan's AC7/AC8 test descriptions above are written mechanism-agnostic (describing the assertion, not the exact call syntax) so they hold regardless of which shape the developer picks. No `PROPOSED` edit needed; flagging for the developer to resolve consistently with whatever ST-02 ships for `defineMetadata`.
- (nit) AC9/AC10's "every existing starter demo/story/test" literal update is only machine-verified for the package-test suite and the storybook examples; the four `docs/.vitepress/theme/components/*.vue` demo files are outside every automated gate the project runs today (`pnpm run ci`, `ci:typecheck`, `docs:test` all miss them). This is a pre-existing gap in the project's gate list, not something this story can fix, so the QA plan routes it to an explicit manual-verification step instead (see above) rather than leaving it silently unchecked.

No blocker or unresolved should-fix. Status set to `awaiting-approval` (frontmatter): every acceptance criterion is testable and mapped to a concrete test or manual check; the story is consistent with the approved feature design/architecture and the OQ3 decision it implements; the ST-02 dependency is explicit; the lite review found only two nits (not should-fixes or blockers), neither of which leaves anything in the spec in an unresolved state. The orchestrating chain crosses this story's gate next, under the feature-approval delegation.

## Implementation notes

- `packages/starter/src/metadata.ts`: moved `password`/`checkbox`/`number`/`file` out of `StarterFieldProperties` into a new exported `StarterTypeProperties` interface, wired via `starterMetadata = defineMetadata<...>().withFieldProps<StarterTypeProperties>()`, per OQ3. `date`, `array`, `choicePicker`, `wizardSummary` left untouched (AC5/AC6, confirmed by the golden-equality tests).
- `extendMetadata` gained a fifth generic, `ExtraTypeProperties extends object = object`, merged against `StarterTypeProperties` with the same per-key `Omit<Built-in, keyof Extra> & Extra` style as the other four bags (AC7/AC8).
  - **Deviation:** could not implement this merge by chaining `.withFieldProps<Omit<StarterTypeProperties, keyof ExtraTypeProperties> & ExtraTypeProperties>()` on the inner `defineMetadata<...>()` call, as the architecture reference's wording suggested. `withFieldProps`'s exact-keys constraint checks its type parameter against `keyof FieldValueTypes`, and inside `extendMetadata`'s own generic body `FieldValueTypes` is itself an unresolved generic expression (`Omit<StarterValueTypes, keyof ExtraValueTypes> & ExtraValueTypes`), which the constraint cannot reduce to a concrete key set at that point, so TypeScript rejects the chained call. Worked around by building the returned carrier object directly (reusing `defineMetadata<...>()`'s other five fields, casting `typeProperties` to the merged type), bypassing the constrained generic rather than fighting it. The merge's runtime/type behavior for AC7/AC8 is unaffected; only the mechanism differs from the architecture reference's literal phrasing. Not escalated as a feature-level amendment: the public contract (`extendMetadata`'s signature and merge semantics) is unchanged, only an internal implementation detail inside a function the architecture already said "gains a fifth type parameter" for, without mandating the exact chaining mechanism.
- `StarterFormTemplate.vue`: the five reads (`password?.showStrengthBar`, `number?.min/max/step` x2, `checkbox?.falseAsUndefined`, `file?.accept`) became flat reads. Discovered during implementation that the engine's slot-prop type (`Attributes['fieldMetadata']`, built from `ReadOnlyFieldType<fieldTypes, extendedProperties>` in `DynamicFormTemplate.vue`) does not thread `typeProperties` through at all — confirmed deliberate per ST-02's own architecture reference ("No change to `DynamicFormTemplate.vue`... the slot typing via `ReadOnlyFieldType` must keep resolving without a code change") and ADR 4 (only the top-level authoring type narrows; `computedProps`'s `thisField`/`childFields` and the slot's `fieldMetadata` both stay at the widened view, and that widened view was never extended to include per-type properties). So `s.fieldMetadata.min` etc. do not type-check: the slot prop's widened type only carries `StarterFieldProperties`, not a leaf's own `StarterTypeProperties` entry. Added a small local helper, `typeProps(fieldMetadata)`, that casts the widened `fieldMetadata` to also expose the four built-in per-type properties (all `Partial`, since only the matching field type actually has them at runtime); used at all five call sites instead of a direct property read. This stays inside the starter package (a consumer-space template, not engine code) and changes no public surface; `DynamicFormTemplate.vue` itself is untouched, matching ST-02's explicit scope. Not escalated as a feature-level amendment for the same reason: no architecture decision changes, only a starter-internal reading technique for a gap the architecture already anticipated existing at this layer.
- Reactivity: `typeProps()` returns the same object reference it is given (a pure type-level cast, no new object, no computed). `StarterFormTemplate.analytics.test.ts` was rerun after the literal migration and shows identical render counts (7 tests, unchanged assertions).
- `StarterFormTemplate.readonly.logic.test.ts`'s one non-mechanical literal (`number: { ...numberMetadata, suffix: undefined }`) was rewritten to `{ ...numberMetadata, readonly: true, suffix: 'min' }`: the original nested spread had no matching `numberMetadata.number` to copy from (there was no such key on the fixture either, before or after this story) and had no effect on the test's own assertions (which only check the readonly-mode suffix/placeholder hiding), so it is dropped rather than translated.
- `specs/components.md`'s existing "Starter package (published separately)" section already inventories the starter's surface in detail, contradicting the story's Architecture reference assumption that "the starter package is not separately inventoried in `specs/components.md` today." Flagging this per the architecture reference's own instruction to "confirm this assumption... if it later needs tracking, flag it rather than silently expanding scope": the assumption did not hold, so `specs/components.md` was updated (the `StarterTypeProperties` export, the flattened `password`/`checkbox`/`number`/`file` per-type properties replacing their old grouped-property listing, and `extendMetadata`'s fifth generic) to keep the existing section accurate, not to expand its scope.
- Observed but not caused by this story: `pnpm --prefix docs typecheck` fails on `FormExampleReadonlyMixedForm.vue` (a `vee-validate` `FlattenAndSetPathsType`/`initialTouched` inference error, unrelated to `password`/`checkbox`/`number`/`file` or `typeProperties`; last touched by an unrelated earlier commit, zero diff from this story). Not part of the required gate (`pnpm run ci`/`ci:typecheck` do not run it, confirmed in the project profile); `pnpm docs:build` (the actual required gate) passes cleanly. Flagging for the maintainer rather than fixing, since it predates and is outside this story's scope.
- Fixed two literal-shape regression tests in `packages/starter/src/__tests__/metadata.test.ts` that depended on `defineMetadata()`/`extendMetadata()`'s whole-object runtime shape (`.toEqual(defineMetadata())`): once `starterMetadata`/`extendMetadata()` chain `withFieldProps()`, their returned object no longer carries the `withFieldProps` method `defineMetadata()`'s own unchained return does, so a whole-object comparison no longer holds regardless of this story's own changes (a latent effect of ST-02's additive `withFieldProps` method, surfaced here since this is the first story to chain it inside the starter package). Rewrote both tests to compare the six `MetadataConfiguration` fields individually instead of the whole object.
- Changeset: opened `.changeset/flattened-per-type-starter-properties.md` for `@bach.software/vue-dynamic-form-starter` (minor, per OQ3/OQ5), separate from ST-01/ST-02's shared core changeset, leading with the authoring-DX purpose and calling out the breaking literal-shape move, per the release bookkeeping note.
- Docs: updated `docs/reference/starter-field-properties.md` (new "Per-type properties" section, removed the four nested-bag sections), `docs/reference/starter-field-types.md` (checkbox/password/number/file sections), `docs/reference/starter-extend-metadata.md` (signature, table, and Collision semantics' per-type key-level-replacement caveat, AC8), `docs/guide/starter-template.md` and `docs/examples/validation.md` (stale nested-bag cross-references), and the four `docs/.vitepress/theme/components/*.vue` demo files the QA plan named (`FormExampleClientOnboardingPlanner.vue`, `FormExamplePackSwitch.vue`, `FormExampleValidationPassword.vue`, `FormExampleValidationConfirmPassword.vue`) plus `playgrounds/storybook/stories/StarterForm.examples.ts`'s five literals. `docs/guide/extending-starter.md` had no matching literal to update (confirmed by search).

### Verification commands
- `cd packages/starter && npx vitest run src/__tests__/metadata.test.ts`
- `pnpm run ci:test`, `pnpm run ci:lint`, `pnpm run ci:typecheck` (repo root; rebuild `packages/core` then `packages/starter` first — `pnpm --filter @bach.software/vue-dynamic-form build && pnpm --filter @bach.software/vue-dynamic-form-starter build` — since both are consumed via their built `dist/` by the starter package, storybook, and docs)
- `pnpm -r ci:test:coverage`
- `pnpm docs:build` (docs changed); `pnpm --prefix docs typecheck` and `pnpm docs:test` optionally, per the pre-existing, unrelated failure noted above

## Verification report
Filled by qa-verifier after implementation.

### Quality gates
- `pnpm --filter @bach.software/vue-dynamic-form build` and `pnpm --filter @bach.software/vue-dynamic-form-starter build`: both pass.
- `pnpm run ci:test`: pass. core 1038 tests, starter 1120 tests, docs 108 tests, all green.
- `pnpm run ci:lint`: pass (core, starter, docs/storybook extras).
- `pnpm run ci:typecheck`: pass (core, starter, storybook).
- `pnpm -r ci:test:coverage`: core 98.50%/93.13%/98.38% stmts/branch/funcs; starter 99.75%/95.18%/95.57%. No drop; `metadata.ts` is 100% covered.
- `pnpm docs:build`: compiles cleanly.
- `pnpm --prefix docs typecheck`: fails on a pre-existing, unrelated `vee-validate` `initialTouched` inference error in `FormExampleReadonlyMixedForm.vue`. Confirmed via `git log`/`git diff main...HEAD` that this file carries zero diff from this story (last touched by an earlier, unrelated commit). Not a required gate per the profile; not a blocker.

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| AC1 password flattens, wrong-type is compile error | Pass | `metadata.test.ts`: `'flattens showStrengthBar directly onto a password field'`, `'rejects showStrengthBar on a text field'` |
| AC2 checkbox flattens | Pass | `metadata.test.ts`: `'flattens falseAsUndefined directly onto a checkbox field'`, `'rejects falseAsUndefined on a text field'` |
| AC3 number flattens | Pass | `metadata.test.ts`: `'flattens min/max/step directly onto a number field'`, `'rejects min/max/step on a text field'` |
| AC4 file flattens | Pass | `metadata.test.ts`: `'rejects accept on a text field'`; runtime flattened read in `StarterFormTemplate.vue` `typeProps()` |
| AC5 multi-part bags stay nested | Pass | `metadata.golden.ts`'s `GoldenFieldProperties` still carries `array`/`choicePicker`/`wizardSummary`; golden-equality test enforces it |
| AC6 `date` left untouched | Pass | `metadata.test.ts`: `'keeps the date bag nested and untouched'`; `date` stays in `StarterFieldProperties`/`GoldenFieldProperties`, absent from `StarterTypeProperties` |
| AC7 `extendMetadata` per-type-key merge | Pass | `metadata.test.ts` `describe('when the consumer adds their own per-type property to a built-in type')` |
| AC8 key-level replacement, documented | Pass | `metadata.test.ts` `describe('when the consumer does not re-list a built-in per-type property')`; `docs/reference/starter-extend-metadata.md` states the per-type replacement caveat explicitly |
| AC9 no rendered-output change | Pass | Full starter suite green (1120 tests) with only literal-shape edits; `StarterFormTemplate.analytics.test.ts` rerun, 7 tests, same render-count assertions |
| AC10 every nested-bag literal migrated | Pass | Verified via grep: no remaining `password: {`/`checkbox: {`/`number: {`/`file: {` nested literals in touched test/story/docs files; `StarterFormTemplate.readonly.logic.test.ts`'s one non-mechanical literal correctly rewritten (confirmed by diff, assertions unchanged) |
| Edge case: unrelated type offers none of the four props | Pass | `metadata.test.ts`: `'does not offer any flattened per-type property on an unrelated type'` |
| Edge case: `extendMetadata()` default still exposes built-ins | Pass | `metadata.test.ts`: `'is equivalent to the built-in catalogue without generics, across all five generics'` |

### Prototype comparison
Not applicable: this story has no design reference and no visual change (AC9), consistent with the feature's no-UI-surface scope.

### Compliance findings
- `specs/components.md`'s Starter package section updated for `StarterTypeProperties`, the flattened per-type properties, and `extendMetadata`'s fifth generic, correcting the story's own wrong assumption that the starter wasn't inventoried there (verified: section already existed and now accurately reflects the new shape).
- Docs updated and consistent: `docs/reference/starter-field-properties.md` (new "Per-type properties" section, `date` left under its own nested section), `starter-field-types.md`, `starter-extend-metadata.md` (collision semantics extended with the per-type key-level-replacement rule), `docs/guide/starter-template.md`, `docs/examples/validation.md`, plus the four `docs/.vitepress/theme/components/*.vue` demo files and `playgrounds/storybook/stories/StarterForm.examples.ts` literal migrations, all confirmed by grep/read.
- Changeset `.changeset/flattened-per-type-starter-properties.md` present, `@bach.software/vue-dynamic-form-starter` minor bump, leads with the authoring-DX purpose, calls out the breaking literal-shape move and the new `extendMetadata` generic, matches OQ3/OQ5.
- Three deviations recorded in Implementation notes, all verified as real, correctly scoped, and non-silent:
  1. `extendMetadata`'s per-type merge built directly instead of via a chained `.withFieldProps()` call: confirmed in `packages/starter/src/metadata.ts` with the stated reason (the exact-keys constraint can't resolve against an open generic `FieldValueTypes` inside `extendMetadata`'s own body); public contract (signature, merge semantics) unchanged, correctly not escalated as a feature-level amendment.
  2. `StarterFormTemplate.vue`'s local `typeProps()` cast helper: confirmed present and consistent with ST-02's own architecture note that `DynamicFormTemplate.vue`'s widened slot-prop type never carries `typeProperties`; stays starter-internal, no engine or public-surface change.
  3. `specs/components.md` assumption correction: confirmed the section already existed and was updated, not expanded in scope.
- The fourth note (pre-existing docs typecheck failure) is observed, correctly flagged for the maintainer, and correctly not treated as this story's responsibility to fix; confirmed unrelated and pre-existing via git history.
- No undocumented spec deviations found. No silent override of any feature-level decision: OQ3's flatten/keep-nested split is implemented exactly as decided.

### Verdict
**Pass.** All 10 acceptance criteria and both edge cases hold with concrete evidence; all quality gates pass; render-count regression guard holds; documentation, `specs/components.md`, and the changeset are all in order; every recorded deviation is real, correctly scoped, and non-silent. This is the last story of FEAT-017: the feature can move to `done` once the maintainer reviews.

Reminder to the maintainer: link the PR in this story's frontmatter (`pr: ""`).
