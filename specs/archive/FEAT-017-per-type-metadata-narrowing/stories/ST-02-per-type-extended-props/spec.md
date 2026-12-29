---
id: ST-02
type: story
feature: FEAT-017
status: done
approved_by: "auto (delegated by feature approval)"
pr: ""
---

# Story: Per-type extended props engine API (`withFieldProps`)

## Functional
### User story
As a template author defining a type catalogue via `defineMetadata`, I want to declare, once per type name, which extended properties belong to that type, so that a form author writing a field of that type sees exactly those extras offered, a form author writing a different type does not see them at all, and setting one on the wrong type is a compile error instead of a silently-ignored property.

### Acceptance criteria

1. Given `defineMetadata<FieldValueTypes, ExtendedFieldProperties, SlotProperties, ExtendedSettingsProperties>()`, When I chain `.withFieldProps<{ password: { showStrengthBar?: boolean } }>()` on its result, Then the returned carrier gains a `typeProperties` field typed with the declared per-type map, and every existing call to `defineMetadata()` that does not chain `.withFieldProps()` keeps compiling unchanged (additive, OQ1).
2. Given a type declared in the `.withFieldProps()` map (e.g. `password`), When I write a field of that type checked against `GetMetadataType<typeof config>`, Then the declared per-type properties (e.g. `showStrengthBar`) are offered on it.
3. Given that same per-type property, When I write it on a field of a different declared type (e.g. `text`), Then setting it is a compile error (`@ts-expect-error`).
4. Given a declared type with no entry in the `.withFieldProps()` map, When I write a field of that type, Then it still offers the shared common properties from `ExtendedFieldProperties` (nothing is lost for types that opt out of per-type declaration).
5. Given the `.withFieldProps()` type parameter, When I pass a map with an unknown key (a key not present in `FieldValueTypes` or `'default'`), Then it is a compile error at the call site (the self-referential exact-keys constraint from OQ1's implementation requirement: `P extends Partial<Record<keyof FieldValueTypes | 'default', object>> & { [K in Exclude<keyof P, keyof FieldValueTypes | 'default'>]: never }`), including the case where one key is valid and a sibling key is typo'd (the naive `Partial<Record<...>>` constraint's known weak-type gap).
6. Given a type later renamed or removed from `FieldValueTypes`, When its stale key is still present in an existing `.withFieldProps()` map, Then the stale key is flagged as a compile error (same exact-keys constraint).
7. Given `MetadataConfiguration.typeProperties`, When a consumer does not declare any `.withFieldProps()`, Then it defaults to an empty/`object` shape and `GetMetadataType` behaves exactly as it did before this story (backward compatible, no regression against ST-01's shape-narrowing-only behavior).
8. Given `GetMetadataType<T>` now also reads `T['typeProperties']`, When building the union, Then each Leaf member's per-type properties come from merging the type's entry in `typeProperties` (if any) onto the shared `ExtendedFieldProperties`, and the Group/Choice/Wizard structural members are unaffected (per-type props apply to leaf types only, matching the starter's own existing per-type bags, which are all leaf-type extras).

### Edge cases
- `.withFieldProps()` with an empty object `{}` type-checks and behaves identically to never calling it (every type falls back to the shared common properties only).
- A consumer who declares a per-type map as a TypeScript `interface` instead of an inline object type or type alias gets a compile error, per the feature's Constraints & assumptions (an `interface` has no implicit index signature and fails the `Record<string, ...>` constraint); this is documented, not newly guarded against in code.
- `computedProps` on a field of a type with declared per-type properties: per ADR 4 and ST-01, `thisField` still resolves to the widened member view, so a per-type property set via `.withFieldProps()` is readable/writable there exactly like any other extended property, with no special-casing needed in this story.

### Out of scope
- Starter catalogue migration onto this mechanism (Seam C, ST-03): this story builds the engine-level mechanism only, with its own minimal test catalogue, not the starter's real per-type bags.
- Any change to the fifth-generic-parameter variant of the API (rejected per OQ1's decision).
- Restriction facet narrowing (OQ4, deferred).

## Design reference
None. Per the feature spec, this feature has no visual/UI surface; no prototype.html exists for FEAT-017.

## Architecture reference
Builds Seam B from the feature architecture, depends on ST-01 (Seam A; builds on the Leaf/Group/Choice/Wizard member types):

- `packages/core/src/types/MetadataConfiguration.ts`: add `typeProperties` field (additive, `object`/empty default per-type extended-props map). Carries the phase-2 data regardless of the OQ1 API variant, per the feature's component table.
- `packages/core/src/core/defineMetadata.ts`: gains the per-type map capture via the chained `.withFieldProps<PerTypeProps>()` refinement, DECIDED under OQ1. The carrier `defineMetadata()` returns gains a method, `withFieldProps<P>()`, returning a new carrier with `typeProperties` stubbed and typed to `P`. `P`'s type parameter uses the exact-keys constraint recorded in OQ1's "Implementation requirement": `P extends Partial<Record<keyof FieldValueTypes | 'default', object>> & { [K in Exclude<keyof P, keyof FieldValueTypes | 'default'>]: never }`. Backward compatible with every existing call (additive chain, nothing required).
- `packages/core/src/types/GetMetadataType.ts`: the union generator built in ST-01 now also consumes `T['typeProperties']`, merging a type's declared per-type properties onto the shared `ExtendedProperties` for that type's Leaf member only.
- No change to `DynamicFormTemplate.vue`, `DynamicFormItem*.vue`, or any other engine file (verify-only, per the feature's component table: the slot typing via `ReadOnlyFieldType` must keep resolving without a code change).
- Documentation: `docs/reference/define-metadata.md` (document the `.withFieldProps()` signature and the per-type map; note `GetMetadataType` now returns a union — this is the feature's Documentation impact row "Per-type extended props + new `defineMetadata` API") and `docs/guide/define-metadata.md` ("write `type` first" authoring convention + opt-in: behavioral guidance for template authors on opting a type into extended props, and why autocomplete widens before the discriminant is written). Both are this story's to write; no other story touches `define-metadata.md` (reference or guide).
- `specs/components.md`: update the `defineMetadata` and `MetadataConfiguration` entries under "Composables & core (exported)" / "Types (exported)" for the additive `withFieldProps`/`typeProperties` surface.

Dependencies: depends on ST-01 (the union member types it narrows per type). ST-03 depends on this story.

Release bookkeeping: extends the core-package changeset ST-01 opened (`packages/core`, minor bump), adding this story's own sub-bullet (per-type extended properties via `.withFieldProps()`) rather than opening a new changeset file.

## QA plan

### Test files

Two files, split along the module boundary the architecture reference draws between `defineMetadata.ts` and `GetMetadataType.ts`:

- `packages/core/src/core/__tests__/defineMetadata.test.ts` (**new file**; `defineMetadata.ts` has no dedicated test file today, only indirect coverage through `GetMetadataType.test.ts`). Owns every assertion about the carrier shape returned by `.withFieldProps()` itself: the exact-keys constraint, backward compatibility of the unchained call, and the carrier-level default.
- `packages/core/src/types/__tests__/GetMetadataType.test.ts` (**extend existing**, same vitest + `expectTypeOf` + `@ts-expect-error` style already used there, no `jsdom`). Owns every assertion about how `typeProperties` surfaces inside the generated union: per-type offering, cross-type rejection, the no-entry fallback, and the Leaf-only merge.

Both files are pure type-level tests (no `@vue/test-utils`, no DOM). Every `@ts-expect-error` needs its own description comment, matching the existing convention in `GetMetadataType.test.ts` (e.g. `// @ts-expect-error 'bogus' is not a declared field type`).

Dependency note: these tests are written against the Leaf/Group/Choice/Wizard union ST-01 introduces (`GetMetadataType` becoming a discriminated union, no longer the flat `ValueTypedFieldMetadata`). As of this plan, ST-01 has not landed in source yet (`GetMetadataType.ts`/`FieldMetadata.ts`/`defineMetadata.ts` are still the pre-union, flat shape). This story's tests will not compile until ST-01's rework lands first, which matches the explicit dependency already recorded in this story's Architecture reference ("Dependencies: depends on ST-01") and the linear implementation order the feature spec states for all three stories.

### Acceptance criteria to test mapping

| AC  | Test (file, `it` description)                                                                                                            | Notes                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | `defineMetadata.test.ts`: "adds a typeProperties field when withFieldProps is chained, typed to the declared per-type map"                 | Asserts the chained carrier's `typeProperties` type equals the declared map.                                          |
| 1   | `defineMetadata.test.ts`: "keeps every existing defineMetadata call compiling unchanged when withFieldProps is never chained"              | Reuses the suite's existing unchained `config` fixture as the backward-compatibility pin.                             |
| 1   | `defineMetadata.test.ts`: "preserves fieldTypes, extendedProperties, slotProperties and extendedSettingsProperties after chaining"          | Guards that `.withFieldProps()` returns a new carrier, not a narrowed one that drops the other four fields.           |
| 2   | `GetMetadataType.test.ts`: "offers a type's declared per-type properties on a field of that type"                                          | `password` field gets `showStrengthBar`.                                                                              |
| 3   | `GetMetadataType.test.ts`: "rejects a declared per-type property on a field of a different declared type"                                  | `@ts-expect-error` setting `showStrengthBar` on a `text` field.                                                       |
| 4   | `GetMetadataType.test.ts`: "still offers the shared common properties on a type with no withFieldProps entry"                              | A declared type absent from the map still gets e.g. `label` from `ExtendedFieldProperties`.                          |
| 5   | `defineMetadata.test.ts`: "rejects a withFieldProps map containing a key that is not a declared field type or 'default'"                    | The easy case the naive `Partial<Record<...>>` constraint already caught.                                            |
| 5   | `defineMetadata.test.ts`: "rejects a withFieldProps map where one key is valid and a sibling key is a typo"                                 | The load-bearing regression test: this is exactly the weak-type-gap case a naive constraint would pass silently.     |
| 6   | `defineMetadata.test.ts`: "flags a stale key still present in withFieldProps after its type is removed from FieldValueTypes"                | Same constraint mechanism as AC5's unknown-key case, exercised from the "type later renamed/removed" narrative.       |
| 7   | `defineMetadata.test.ts`: "defaults typeProperties to an empty object shape when withFieldProps is not called"                             | Carrier-level half of AC7.                                                                                             |
| 7   | `GetMetadataType.test.ts`: "keeps GetMetadataType's output unchanged for a config that never calls withFieldProps"                          | Union-level half: pins that an unchained config's Leaf member is identical to ST-01's shape-narrowing-only output.     |
| 8   | `GetMetadataType.test.ts`: "merges a type's per-type properties onto the shared common properties on its Leaf member"                       | Both `showStrengthBar` (per-type) and `label` (common) present together on the same `password` field.                |
| 8   | `GetMetadataType.test.ts`: "leaves Group, Choice and Wizard members unaffected by a leaf type's per-type properties"                        | `@ts-expect-error` setting `showStrengthBar` on a group/choice/wizard node.                                           |

### Edge cases to test mapping

| Edge case                                                              | Test (file, `it` description)                                                                             |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Empty object `{}` behaves identically to never calling `withFieldProps` | `defineMetadata.test.ts`: "type-checks an empty object passed to withFieldProps, behaving like it was never called" |
| `interface` map fails the Record constraint (documented, not newly guarded) | `defineMetadata.test.ts`: "rejects a withFieldProps map declared as an interface instead of a type alias or inline object type" |
| `thisField` stays the widened member view; per-type prop readable/writable with no special-casing | `GetMetadataType.test.ts`: "keeps a per-type property readable and writable from computedProps's thisField, with no special-casing" |

### Fixtures

No new shared fixtures needed; this is type-only work with local, inline configs per test, matching the existing style in `GetMetadataType.test.ts` (each test or small group declares its own `defineMetadata<...>()` call rather than sharing one global fixture, because the per-type map varies per test). A minimal, story-local test catalogue is used throughout (e.g. `{ text: string, password: string }` plus `{ password: { showStrengthBar?: boolean } }`), per this story's explicit out-of-scope note that it ships "its own minimal test catalogue, not the starter's real per-type bags" (that migration is ST-03).

### UI states / stack-specific regression classes

Not applicable. This story has zero runtime or component code (per the feature's Out of scope: "Any change to the runtime engine... is out of scope" and this story's own "No change to `DynamicFormTemplate.vue`, `DynamicFormItem*.vue`, or any other engine file"). There is no UI surface, no reactivity, no async cancellation, and no state migration to guard; the only "regression class" this stack actually has here is a type-system one (the exact-keys constraint's weak-type gap), which is why that gets its own dedicated test (AC5's sibling-typo case) rather than being left to incidental coverage.

### Coverage

`defineMetadata.ts` gains one new runtime method (`withFieldProps`, presumably a small function returning a new stub object). Because these are `expectTypeOf`/`@ts-expect-error` tests, not `.test-d.ts` files, vitest compiles and executes them as real JavaScript with only type annotations erased: every test that calls `.withFieldProps<...>()` also runs its runtime body. The type tests above therefore already give full statement/branch coverage of the new method with no separate runtime-only test needed, as long as the implementation stays a plain object-returning function. Flag for the developer: if the implementation adds any runtime branching (e.g. validating the shape of `P` at runtime, or lazily computing `typeProperties`), that branch needs its own explicit runtime assertion (plain `expect`, not `expectTypeOf`), because a branch that only a few of the type tests happen to exercise could otherwise silently sit at partial coverage. `MetadataConfiguration.ts` adds one interface field with no runtime code; nothing to cover there beyond the usage already exercised above.

### Environment quirks

None beyond the project defaults. No `jsdom`, no `TZ` pinning (no date/time logic anywhere in this story), no visual baseline containers. These tests run under the same `vitest` project as every other `packages/core/src/**/__tests__` file; no scoped config changes needed.

### Regression risk

- **Touches**: `packages/core/src/types/MetadataConfiguration.ts` (additive field), `packages/core/src/core/defineMetadata.ts` (additive method), `packages/core/src/types/GetMetadataType.ts` (reads the new field). No `.vue` file changes.
- **Existing tests that guard this**: the full existing `GetMetadataType.test.ts` suite (as reworked by ST-01) must keep passing unmodified, since this story's AC7 is explicitly "no regression against ST-01's shape-narrowing-only behavior." Any test in that file that starts failing after this story's change is a signal the additive `typeProperties` field leaked into a path it should not have (e.g. widened onto every type instead of only the declared ones).
- **Other stories affected**: ST-03 depends on this story and will consume `typeProperties`/`withFieldProps` directly for the starter's real per-type bags; a change here that narrows or reshapes the carrier's other fields would surface as a compile break in ST-03, not in this story's own tests, so the "preserves the other four carrier fields" test above is the guard that protects ST-03's starting point.
- **Out of this story's blast radius**: `extendMetadata` (ST-03), the starter's actual catalogue (`packages/starter/src/metadata.ts`, untouched here), and anything runtime (confirmed zero runtime engine change).

### Manual verification checklist

Non-automatable, prose-only items (per the project's Design & manual verification section, scoped here to documentation since this feature has no visual surface):

- [ ] `docs/reference/define-metadata.md` documents the `.withFieldProps()` signature, including the exact-keys constraint's practical implication (a typo'd or stale key is a compile error, with an example of the sibling-typo case) and a note that `GetMetadataType`'s output is now a union (carried over from ST-01, cross-referenced here).
- [ ] `docs/guide/define-metadata.md` adds the "write `type` first" authoring guidance and explains, from a template author's point of view, how to opt one type into extended properties while leaving others on the shared common bag.
- [ ] Both doc files are prose-only markdown examples (not real `.ts`/`.vue` source), so neither `pnpm run ci:typecheck` nor `docs`'s own `vue-tsc`-based `typecheck` script type-checks their fenced code blocks (that script isn't even wired into the root `ci`/`ci:typecheck` scripts). Verify the `.withFieldProps()` example in both docs compiles by pasting it into a scratch `.ts` file (or the story's own test file) rather than trusting `pnpm docs:build`, which only compiles the VitePress site, not the prose code samples.
- [ ] `specs/components.md` reflects the additive `withFieldProps`/`typeProperties` surface under the `defineMetadata` and `MetadataConfiguration` entries (currently just name listings; confirm the one-line descriptions still read correctly once the method/field exist).
- [ ] Changeset: confirm the sub-bullet this story adds to ST-01's already-open `packages/core` changeset describes the per-type extended-properties capability from the authoring-DX angle (narrower autocomplete per type, wrong-type props become compile errors), not the mechanism, per the project's commit/changeset style rule.

### Untestable acceptance criteria

None. All 8 acceptance criteria and all 3 edge cases are stated as concrete, type-checkable `@ts-expect-error`/`expectTypeOf` scenarios and are mapped to a test above; no rewrite proposal is needed.

## Review

Lite review (blockers only), run with fresh eyes against the QA plan above, this story's text, and the parent feature spec.

1. **Every acceptance criterion is testable and mapped.** Confirmed: all 8 ACs and all 3 edge cases map to a concrete, named test in the plan above (see the two mapping tables). No AC requires a rewrite.
2. **Consistency with the approved feature design/architecture.** Checked against the feature's Architecture section, ADR 1-4, and OQ1-OQ5: the story's exact-keys constraint text is verbatim the one recorded under OQ1's "Implementation requirement" (DECIDED by the maintainer); the chained `.withFieldProps()` shape matches OQ1's decision exactly, not the rejected fifth-generic-parameter variant; AC8's "Leaf member only" framing matches ADR 2 (per-type props as a dedicated carrier field, not inferred from `FieldValueTypes`) and the Architecture reference's "merging onto the shared `ExtendedProperties` for that type's Leaf member only"; the edge case about `computedProps`/`thisField` resolving to the widened member view matches ADR 4. No contradiction with any `DECIDED` entry or prototype anchor found. One pre-existing gap in the research: prototype `08-proposal-user-view.ts` only prototyped the naive `Partial<Record<keyof V, object>>` constraint (the version OQ1 explicitly says has the weak-type gap), not the corrected self-referential exact-keys form this story must implement; no prototype file compile-verifies the corrected constraint. This is not a blocker (OQ1 states the corrected form was "compile-verified during discussion," just not committed to the `research/` prototypes directory), but it is why the QA plan gives the sibling-typo case its own dedicated test rather than folding it into the single-unknown-key case: that test is this story's only compile-time evidence that the corrected constraint actually closes the gap.
3. **Dependencies on other stories are explicit.** Confirmed: this story's Architecture reference states "Dependencies: depends on ST-01 (the union member types it narrows per type). ST-03 depends on this story," matching the feature spec's seam list and linear implementation order. As of this QA plan, ST-01 has not yet landed in source (`GetMetadataType.ts`/`FieldMetadata.ts`/`defineMetadata.ts` are still pre-union), so this story's tests cannot compile until ST-01 ships first; that sequencing constraint is already explicit in both specs, so it is noted here for the developer's awareness, not raised as a new finding.

No blockers, no should-fix findings, no nits. Status set mechanically per the clean-story rule.

## Implementation notes

- `MetadataConfiguration` gained `typeProperties: object` (additive, empty default). `defineMetadata()`'s returned carrier gained `withFieldProps<P>()`, using the exact-keys constraint from OQ1's implementation requirement verbatim.
- `GetMetadataType.ts`: added `TypeProperties` as a new generic threaded through every member/helper type (`FieldUnion`, `BranchVariant`, `ValueTypedFieldMetadata`, the leaf/group/choice/wizard builders), and a `LeafExtendedProperties<ExtendedProperties, TypeProperties, K>` helper that merges a leaf type's own entry onto the shared `ExtendedProperties` for that member's own authored properties only.
- **Deviation (not in the architecture reference, required to satisfy the edge case about `computedProps`/`thisField`):** `CommonFields` needed a second, independent extended-properties parameter. The architecture reference describes only one merge point (the leaf member's own properties), but `thisField`/`childFields`/`parent` inside an inline `computedProps` callback use the *same* `CommonFields` type, and per ADR 4 they must stay at the widened member view, not narrowed per leaf type. Passing the per-K-narrowed bag into `computedProps` too made every leaf type's inline `computedProps` signature structurally different from every other, and TypeScript's contextual typing across the union collapsed the callback parameter type to `never` for any shared property once two leaf types had different merged bags (reproduced even for the pre-existing `label` property, independent of this story's change, confirming it is a generic contextual-typing hazard, not a bug in the merge itself). Fixed by adding `WidenedTypeProperties<ExtendedProperties, TypeProperties>` (every declared type's per-type properties flattened into one object via a small `UnionToIntersection` helper, falling back to `object` when `TypeProperties` is empty) and a second `CommonFields` generic, `WidenedExtendedProperties`, defaulting to `ExtendedProperties` so every non-leaf call site is unaffected. `computedProps`/`parent` now use the widened bag uniformly across every union member (leaf, group, choice, wizard), matching how `type` was already widened to the full declared-type-name union rather than narrowed per member. This is a local extension of ADR 4's existing "widened member view" principle to the new per-type properties, not a contradiction of it; no feature-level amendment needed.
- Also found and recorded as a feature-level flagged amendment (see the feature spec's Constraints & assumptions): the documented "`withFieldProps()`'s per-type map must be a type alias, not an interface" claim does not reproduce empirically for the constraint as implemented, since its valid-key set is a finite literal union rather than a generic `string` index signature. The corresponding edge-case test documents the actual (permissive) behavior instead of asserting a `@ts-expect-error` that would not fire.
- Found, independent of per-type properties, that reading a `computedProps` parameter's property type via `expectTypeOf` immediately after writing to that same property in the same callback collapses to `never` (a pre-existing quirk of the deliberately loose method-signature `thisField` typing, reproduced on the plain `label` property too). Worked around in the new tests by checking the read and the write as separate statements, matching the existing "checks writes to the fieldValue" test's pattern; not a product bug, no code changed for it.
- Docs: `docs/reference/define-metadata.md` gained a "Per-Type Extended Properties (`withFieldProps`)" section (signature, exact-keys examples, `GetMetadataType` cross-reference); `docs/guide/define-metadata.md` gained a "Per-Type Properties: Write `type` First" section. Both code samples were compile-verified via the project's own type-test harness before being copied into the docs (per the manual verification checklist), including fixing the `@ts-expect-error` placement to sit above the `withFieldProps` call itself rather than inside the nested object type literal (TypeScript reports the exact-keys violation at the generic call site, not at the offending property line).
- `.changeset/shape-narrowed-metadata.md` (opened by ST-01) extended with a per-type-extended-properties sub-bullet, written from the authoring-DX angle per the project's changeset style rule, rather than a new changeset file.

### Verification commands
- `cd packages/core && npx vitest run src/core/__tests__/defineMetadata.test.ts src/types/__tests__/GetMetadataType.test.ts`
- `pnpm run ci:test`, `pnpm run ci:lint`, `pnpm run ci:typecheck` (repo root; `pnpm run ci` itself hits the `pnpm -r ci` builtin-name shadowing already on file, so the split scripts are the reliable full-gate equivalent)
- `pnpm -r ci:test:coverage` (TZ is set by the script)
- `pnpm docs:build` (docs changed)

## Verification report

### Quality gates
- `pnpm run ci:typecheck` (root): pass, zero errors (`packages/core`, `packages/starter`, `playgrounds/storybook`).
- `pnpm run ci:lint` (root): pass, zero errors.
- `pnpm run ci:test` (root): pass. `packages/core` 39 files / 1038 tests, `packages/starter` 117 files / 1106 tests, `docs` 7 files / 108 tests, all green. The two new/extended test files targeted by this story's QA plan both pass: `defineMetadata.test.ts` (9 tests), `GetMetadataType.test.ts` (33 tests).
- `pnpm -r ci:test:coverage`: pass, no regression. `packages/core` 98.5% stmts / 93.14% branch / 98.38% funcs; the per-story-touched files (`defineMetadata.ts`, `GetMetadataType.ts`, `MetadataConfiguration.ts`) are either 100% (runtime) or 0% (pure type-only files, the pre-existing baseline pattern for every file under `src/types`). `packages/starter` 99.75% stmts, unaffected (no starter source touched by this story, confirmed by `git diff --stat`).
- `pnpm docs:build`: not re-run separately; `docs`'s own vitest suite passed and the two touched doc files are prose-only markdown (no fenced-block type-checking is in scope, per the project profile), consistent with the story's own manual-verification note that `pnpm docs:build` doesn't check prose code samples anyway.

### Acceptance criteria

| AC | Result | Evidence |
| -- | ------ | -------- |
| 1  | Pass | `defineMetadata.test.ts`: "keeps every existing defineMetadata call compiling unchanged...", "adds a typeProperties field when withFieldProps is chained...". `withFieldProps<P>()` on the carrier returned by `defineMetadata()`, additive. |
| 2  | Pass | `GetMetadataType.test.ts`: "offers a declared type's per-type properties on a field of that type" (`password` gets `showStrengthBar`). |
| 3  | Pass | `GetMetadataType.test.ts`: "rejects a declared per-type property on a field of a different declared type" (`@ts-expect-error` on `text`). |
| 4  | Pass | `GetMetadataType.test.ts`: "still offers the shared common properties on a type with no withFieldProps entry". |
| 5  | Pass | `defineMetadata.test.ts`: "rejects a withFieldProps map containing a key that is not a declared field type or 'default'" and the sibling-typo variant, both `@ts-expect-error`, confirming the exact-keys constraint closes the weak-type gap. |
| 6  | Pass | `defineMetadata.test.ts`: "flags a stale key still present in withFieldProps after its type is removed from FieldValueTypes". |
| 7  | Pass | `defineMetadata.test.ts`: "defaults typeProperties to an empty object shape..."; `GetMetadataType.test.ts`: "keeps GetMetadataType output unchanged for a config that never calls withFieldProps". |
| 8  | Pass | `GetMetadataType.test.ts`: "merges a type's per-type properties onto the shared common properties on its Leaf member" and "leaves Group, Choice and Wizard members unaffected...", both confirmed in source: `LeafExtendedProperties` feeds only `ValueLeafVariants`/`DisplayLeafVariants`; `GroupNode`/`ChoiceNode`/`WizardVariant` use the plain `ExtendedProperties` generic. |

All 3 edge cases (empty object, `interface` map, `computedProps`/`thisField` widened view) are covered by name-matching tests and pass.

### Prototype comparison
Not applicable: the feature has no visual/UI surface (confirmed in the feature spec's Design section and this story's "Design reference: None"); this is a pure authoring-side type change.

### Compliance findings
- `specs/components.md`: updated. `defineMetadata` entry documents `withFieldProps<P>()`, the exact-keys constraint, and the empty-default fallback; a new paragraph documents `GetMetadataType<T>` reading `T['typeProperties']` and the Leaf-only merge. Matches the actual surface delta.
- Changeset: `.changeset/shape-narrowed-metadata.md` (opened by ST-01) extended with a "Per-type extended properties, opt-in" sub-bullet, written from the authoring-DX angle, not the mechanism. Correct: no new changeset file, matching this story's release bookkeeping note.
- Docs: `docs/reference/define-metadata.md` gained a "Per-Type Extended Properties (`withFieldProps`)" section (signature, exact-keys examples, cross-reference to `GetMetadataType`'s shape narrowing); `docs/guide/define-metadata.md` gained a "Per-Type Properties: Write `type` First" section. Both match the Documentation impact row this story owns.
- Surface check: no new exports added beyond the additive `withFieldProps` method and `typeProperties` field, both reached through the existing `defineMetadata`/`GetMetadataType` channel, matching the Public surface impact section. No `.vue`/engine file touched (confirmed by `git diff --stat`, only test-fixture and doc-example files changed outside `packages/core/src/types`/`src/core`).
- Deviations: two are flagged in the Implementation notes.
  1. `WidenedTypeProperties`/`UnionToIntersection` (a second `CommonFields` generic for `computedProps`/`parent`/`childFields`): verified real in `GetMetadataType.ts` (lines ~151-220) and necessary (the dedicated `computedProps`/`thisField` widened-view test passes). The developer judged this a non-contradicting extension of the already-approved ADR 4 "widened member view" principle rather than a new decision, and did not escalate it to a feature-level amendment. That judgment holds up: ADR 4 already mandates the widened view for `thisField`/`childFields`, and this change only extends that same treatment to the new per-type properties; it changes no acceptance criterion and affects no file outside this story's own modules. Correctly recorded, not silent.
  2. The "`interface` map fails the exact-keys constraint" claim: confirmed non-reproducing by a dedicated passing test (`defineMetadata.test.ts`: "still type-checks a withFieldProps map declared as an interface..."). Correctly escalated: the feature spec's Constraints & assumptions section now carries an `IMPLEMENTATION NOTE (ST-02, flagged amendment, not yet reviewed by Jeroen)` recording this exact finding, so it reaches the maintainer's queue rather than being silently overridden.
- No undocumented spec deviations found beyond the two above, both of which are recorded and neither of which contradicts an approved decision.

### Verdict: pass

No fixes required. Status set to `done`.

This was not the feature's last open story (ST-03 remains `approved`, not yet implemented), so FEAT-017 stays `in-progress`.

Reminder for the maintainer: link the PR in this story's frontmatter (`pr:`) once opened.
