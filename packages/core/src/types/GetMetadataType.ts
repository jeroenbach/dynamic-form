import type { Ref } from 'vue';
import type { ComputedPropsFieldType, FieldMetadata, ReadOnlyFieldType, WizardConfig } from '@/types/FieldMetadata';
import type { FieldValueOf, MetadataConfiguration } from '@/types/MetadataConfiguration';

/**
 * Gets the `FieldMetadata` type that belongs to your `defineMetadata()` configuration.
 *
 * Use it to type the metadata tree you pass to `DynamicForm`, so you get
 * autocomplete for your own field types and extra properties. It also types the
 * `fieldValue` parameter of `computedProps` with the value type you declared for
 * the field's `type`: a field typed `text: string` receives `Ref<string | undefined>`.
 *
 * The result is a discriminated union, one member per field shape: a value-holding
 * leaf (your declared types), a display-only leaf (a type whose value is `never`,
 * e.g. a heading), a group (has `children`), a choice (has `choice`), and a wizard
 * (`wizard: true`). Each member only offers the properties that apply to that shape,
 * so writing `displayOrder` on a leaf, or `restriction` on a group, is a compile error.
 *
 * When the configuration chains `.withFieldProps()`, a value-holding or display-only
 * leaf's extended properties are additionally narrowed to that type's own declared
 * entry (on top of the shared properties every member gets), so a property declared
 * for one type is offered only on that type and is a compile error on any other.
 *
 * @example
 * const config = defineMetadata<{ text: string }, { label?: string }>();
 * const metadata: GetMetadataType<typeof config>[] = [
 *   { name: 'firstName', type: 'text', label: 'First name' },
 * ];
 */
export type GetMetadataType<T extends MetadataConfiguration> = ValueTypedFieldMetadata<
  Extract<keyof T['valueTypes'], string>,
  T['extendedProperties'],
  T['valueTypes'],
  T['typeProperties']
>;

/**
 * The field type keys whose declared value is `never`: display-only types that hold
 * no value of their own (e.g. a heading or a separator). Containers (group, choice)
 * are allowed to carry one of these as their `type`, since it only decides which
 * template slot renders them.
 */
type DisplayOnlyFieldTypes<ValueTypes extends Record<string, any>> = {
  [K in keyof ValueTypes]: [ValueTypes[K]] extends [never] ? K : never
}[keyof ValueTypes] & string;

/** The field type keys that hold a real value. */
type ValueHoldingFieldTypes<ValueTypes extends Record<string, any>> = Exclude<keyof ValueTypes, DisplayOnlyFieldTypes<ValueTypes>> & string;

/**
 * The field a value-typed `computedProps` function receives and may change.
 * Same as `ComputedPropsFieldType`, with one difference: `parent` is typed with
 * plain `string` field types and optional extended properties. The parent is a
 * read-only reference, and this wider shape keeps the whole tree assignable to
 * components that declare their metadata prop as plain `FieldMetadata`.
 */
export type ValueTypedComputedField<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
> = Omit<ComputedPropsFieldType<ExtendedFieldTypes, ExtendedProperties>, 'parent'> & Readonly<{
  parent: FieldMetadata<string, Partial<ExtendedProperties>>
}>;

/**
 * One `computedProps` function whose `fieldValue` is narrowed to `TValue`.
 *
 * Declared as a method and then extracted on purpose: TypeScript compares method
 * parameters more loosely than arrow-function parameters. That looseness is what
 * keeps a function with a narrowed `fieldValue` assignable to the base
 * `FieldMetadata.computedProps` type, while `thisField` still keeps your own
 * field type names and extended properties.
 *
 * `childFields` entries use `string` and optional extended properties instead.
 * They must match the base type in both directions (a `Ref` only accepts an
 * identical shape), and the optional form is the one shape that does.
 *
 * `thisField`/`childFields` always resolve to this one widened shape, regardless
 * of which shape member the node itself is: `computedProps` runs against the
 * runtime-normalized field, not the authored literal, so only the top-level
 * authoring type is narrowed into shapes.
 */
export type ValueTypedComputedProps<
  TValue,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
> = {
  // eslint-disable-next-line ts/method-signature-style -- the method syntax is load-bearing here, see the comment above
  fn(
    thisField: ValueTypedComputedField<ExtendedFieldTypes, ExtendedProperties>,
    fieldValue: Ref<TValue>,
    childFields: Ref<ReadOnlyFieldType<string, Partial<ExtendedProperties>>[]>,
  ): void
}['fn'];

/**
 * Properties every shape member offers identically, regardless of leaf/group/choice/
 * wizard. Deliberately a plain, hand-written object type rather than `Omit<FieldMetadata,
 * ...>`: building a shape member on top of an `Omit` of the (self-referential) field
 * union defeats TypeScript's ability to contextually type the inline `computedProps`
 * callbacks authors write throughout their metadata (a real, verified compiler limit,
 * not a style preference). Every shape member below is written the same way for that
 * reason: a flat object intersected with this common base, never an `Omit`.
 */
type CommonFields<
  TValue,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  WidenedExtendedProperties extends object = ExtendedProperties,
> = {
  /** See `FieldMetadata.name`. */
  name?: string
  /** See `FieldMetadata.path`. Filled in automatically by the engine. */
  path?: string
  /** See `FieldMetadata.minOccurs`. */
  minOccurs?: number
  /** See `FieldMetadata.autoAddMinOccurs`. */
  autoAddMinOccurs?: boolean
  /** See `FieldMetadata.fieldOptions`. */
  fieldOptions?: FieldMetadata['fieldOptions']
  /**
   * The parent of this field, filled in by the engine. Typed with plain `string`
   * field types and optional extended properties, so the tree stays assignable
   * to a plain `FieldMetadata` prop. See `FieldMetadata.parent`.
   */
  parent?: Readonly<FieldMetadata<string, Partial<WidenedExtendedProperties>>>
  /** See `FieldMetadata.computeOnChildValueChange`. */
  computeOnChildValueChange?: boolean
  /** See `FieldMetadata.skipValidation`. */
  skipValidation?: boolean
  /**
   * Compute field values locally in the component that represents the field.
   * See `FieldMetadata.computedProps`; here `fieldValue` is typed with the value
   * type declared for this field's `type` in `defineMetadata()`.
   *
   * Note that the typing follows `type`, not the tree shape: on a node that also
   * has `children` or `choice`, the runtime value is the group or branch value,
   * not this field's own scalar. Omit `type` on such nodes (then `fieldValue` is
   * `Ref<unknown>`), or leave `fieldValue` unused there.
   */
  computedProps?: ValueTypedComputedProps<TValue, ExtendedFieldTypes, WidenedExtendedProperties>[]
} & ExtendedProperties;

/**
 * The extended properties a value-holding or display-only leaf of field type `K`
 * offers: the shared `ExtendedProperties` plus `K`'s own entry in `TypeProperties`
 * (declared via `defineMetadata().withFieldProps()`), or the shared properties
 * alone when `K` has no entry. Only applied to leaf members; the structural
 * group/choice/wizard members are unaffected, since a per-type declaration is
 * about a field *type*, which only a leaf carries.
 */
type LeafExtendedProperties<
  ExtendedProperties extends object,
  TypeProperties,
  K extends string,
> = ExtendedProperties & (K extends keyof TypeProperties ? TypeProperties[K] : object);

/**
 * Flips a union of object types into one intersection, so every member's own
 * properties become readable together on the same object.
 */
type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (k: infer I) => void ? I : never;

/**
 * Every declared type's per-type properties, merged into one object, regardless of
 * which type a field actually is. `thisField`/`childFields`/`parent` (the widened
 * member view) use this instead of a per-type-narrowed bag, so a
 * per-type property declared via `withFieldProps()` is readable and writable from
 * `computedProps` exactly like any other extended property, with no special-casing:
 * the same reasoning that already widens `type` to every declared type name there,
 * rather than narrowing it to the field's own type. Falls back to `object` (no extra
 * properties) when `TypeProperties` has no entries.
 */
type WidenedTypeProperties<ExtendedProperties extends object, TypeProperties>
  = ExtendedProperties & (keyof TypeProperties extends never ? object : UnionToIntersection<TypeProperties[keyof TypeProperties]>);

/**
 * Properties that only exist on a choice node. Every other shape includes them
 * as optional `never`, so setting one there is a compile error: leaving the key
 * off entirely would not error, because the excess-property check accepts any
 * key that some other union member knows. The `@deprecated` tags are for the
 * editor only: an optional `never` property cannot be hidden from autocomplete,
 * so this strikes the entries through and sorts them last instead. Nothing here
 * was ever a valid property on the shapes that include these exclusions.
 */
interface ChoiceOnlyExclusions {
  /** @deprecated Only available on a choice node. */
  explicitChoiceSelection?: never
  /** @deprecated Only available on a choice node. */
  preserveOnSwitch?: never
  /** @deprecated Only available on a choice node. */
  displayOrder?: never
  /** @deprecated Only available on a choice node. */
  preserveOrder?: never
}

/**
 * Value-bound properties, excluded on shapes that hold no value of their own
 * (display-only leaves, groups, choices, wizards). See `ChoiceOnlyExclusions`
 * for why these are `never` and `@deprecated`.
 */
interface ValueExclusions {
  /** @deprecated Not available here: this shape holds no value to restrict. */
  restriction?: never
  /** @deprecated Not available here: this shape holds no value of its own to validate. For a cross-field rule, set `validation` from `computedProps` instead. */
  validation?: never
  /** @deprecated Only available on a value-holding field. */
  attributes?: never
  /** @deprecated Only available on a value-holding field. */
  isComplexType?: never
}

/**
 * Structural properties that only make sense on a choice node itself or on a wizard/
 * branch, never on a plain leaf, group, or wizard page. Shared by every leaf variant
 * below so a leaf never offers them.
 */
interface LeafShapeExclusions extends ChoiceOnlyExclusions {
  /** @deprecated A leaf cannot be a container; a group is a field with `children` and no value-holding `type`. */
  children?: never
  /** @deprecated Only available on a choice node. */
  choice?: never
  /** @deprecated Only available on a wizard node. */
  wizard?: never
}

/**
 * A value-holding leaf for field type `K` (one `maxOccurs`-variant). Carries
 * `attributes`/`isComplexType`, matching the real catalogue's complex-type fields.
 */
type ValueLeafVariants<
  K extends string,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
>
  = | (CommonFields<FieldValueOf<ValueTypes, K> | undefined, ExtendedFieldTypes, LeafExtendedProperties<ExtendedProperties, TypeProperties, K>, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & LeafShapeExclusions & {
    type: K
    /** Not set: the field occurs once, so `computedProps` receives a single value. */
    maxOccurs?: undefined
    restriction?: FieldMetadata['restriction']
    validation?: FieldMetadata['validation']
    attributes?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
    isComplexType?: boolean
  })
  | (CommonFields<FieldValueOf<ValueTypes, K> | FieldValueOf<ValueTypes, K>[] | undefined, ExtendedFieldTypes, LeafExtendedProperties<ExtendedProperties, TypeProperties, K>, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & LeafShapeExclusions & {
    type: K
    /** The maximal occurrence of a value. The engine repeats the field only when this is greater than 1. */
    maxOccurs: number
    restriction?: FieldMetadata['restriction']
    validation?: FieldMetadata['validation']
    attributes?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
    isComplexType?: boolean
  });

/**
 * A display-only leaf for field type `K` (declared value `never`, e.g. a heading):
 * no `restriction`, `validation`, `attributes`, or `isComplexType`, since there is
 * no value for any of them to act on.
 */
type DisplayLeafVariants<
  K extends string,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  TypeProperties,
>
  = | (CommonFields<undefined, ExtendedFieldTypes, LeafExtendedProperties<ExtendedProperties, TypeProperties, K>, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & LeafShapeExclusions & ValueExclusions & {
    type: K
    maxOccurs?: undefined
  })
  | (CommonFields<undefined, ExtendedFieldTypes, LeafExtendedProperties<ExtendedProperties, TypeProperties, K>, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & LeafShapeExclusions & ValueExclusions & {
    type: K
    maxOccurs: number
  });

/** Every key declared across any entry of `TypeProperties`, regardless of which type declared it. */
type AllTypePropertyKeys<TypeProperties> = keyof TypeProperties extends never ? never : keyof UnionToIntersection<TypeProperties[keyof TypeProperties]>;

/** The keys declared under `TypeProperties['default']`, if there is one. */
type DefaultTypePropertyKeys<TypeProperties> = TypeProperties extends { default: infer D } ? keyof D : never;

/**
 * Per-type property keys that belong to some other declared type, not `default`.
 * Without this, a type-less leaf would silently accept every type's per-type
 * properties: TypeScript's excess-property check only rejects a key when every
 * union member excludes it, so leaving these keys unmentioned here is enough to
 * leak them through.
 */
type OtherTypePropertyKeys<TypeProperties> = Exclude<AllTypePropertyKeys<TypeProperties>, DefaultTypePropertyKeys<TypeProperties>>;

/**
 * A type-less leaf: the engine defaults it to the catalogue's injected `default`
 * type, so it offers `default`'s own per-type properties (if declared) and none of
 * any other type's.
 */
type UntypedLeafVariant<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
> = CommonFields<unknown, ExtendedFieldTypes, LeafExtendedProperties<ExtendedProperties, TypeProperties, 'default'>, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & LeafShapeExclusions & {
  [K in OtherTypePropertyKeys<TypeProperties>]?: never
} & {
  /** No `type` set: the node renders through the default slot and its value type is unknown. */
  type?: undefined
  /** The maximal occurrence of a value. See `FieldMetadata.maxOccurs`. */
  maxOccurs?: number
  restriction?: FieldMetadata['restriction']
  validation?: FieldMetadata['validation']
  attributes?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
  isComplexType?: boolean
};

/**
 * A group node: has `children`. May carry a display-only `type` (e.g. `grid`, or a
 * repeatable `heading` section), or no `type` at all; a value-holding type cannot be
 * a group's `type`, since the group shape is picked by `children`, not by `type`.
 */
type GroupNode<
  DisplayType extends string | undefined,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
> = CommonFields<unknown, ExtendedFieldTypes, ExtendedProperties, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & ValueExclusions & ChoiceOnlyExclusions & {
  type?: DisplayType
  maxOccurs?: number
  /** Nested fields rendered inside this field. See `FieldMetadata.children`. */
  children: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
  /** @deprecated A group renders its `children`; only a choice node has `choice`. */
  choice?: never
  /** @deprecated Only available on a wizard node. */
  wizard?: never
};

type GroupVariant<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
>
  = | GroupNode<undefined, ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>
    | { [K in DisplayOnlyFieldTypes<ValueTypes>]: GroupNode<K, ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties> }[DisplayOnlyFieldTypes<ValueTypes>];

/**
 * A choice node: has `choice`. May carry a display-only `type` (e.g. the starter's
 * `type: 'heading'` explicit choice), or no `type` at all. The only shape offering
 * `explicitChoiceSelection`/`displayOrder`/`preserveOrder`/`preserveOnSwitch`.
 */
type ChoiceNode<
  DisplayType extends string | undefined,
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
> = CommonFields<unknown, ExtendedFieldTypes, ExtendedProperties, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & ValueExclusions & {
  type?: DisplayType
  maxOccurs?: number
  /** Mutually exclusive branches. See `FieldMetadata.choice`. */
  choice: BranchVariant<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
  /** @deprecated A choice renders its `choice` branches; only a group or wizard has `children`. */
  children?: never
  /** @deprecated Only available on a wizard node. */
  wizard?: never
  explicitChoiceSelection?: boolean
  preserveOnSwitch?: boolean
  displayOrder?: 'grouped' | 'added'
  preserveOrder?: boolean
};

type ChoiceVariant<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
>
  = | ChoiceNode<undefined, ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>
    | { [K in DisplayOnlyFieldTypes<ValueTypes>]: ChoiceNode<K, ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties> }[DisplayOnlyFieldTypes<ValueTypes>];

/**
 * A wizard node: `wizard: true` (or a `WizardConfig`), pages are its `children`. A
 * co-declared `choice` or `maxOccurs > 1` still type-checks: the engine ignores it
 * with a one-time dev-mode warning instead of rejecting it, so there is no
 * type-level guard against that combination here.
 */
type WizardVariant<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
> = CommonFields<unknown, ExtendedFieldTypes, ExtendedProperties, WidenedTypeProperties<ExtendedProperties, TypeProperties>> & ValueExclusions & ChoiceOnlyExclusions & {
  type?: undefined
  maxOccurs?: number
  wizard: true | WizardConfig
  children: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
  choice?: ValueTypedFieldMetadata<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>[]
};

/**
 * The raw shape union, before `maxOccursTotal`/`presenceValue` are decided. Those two
 * properties are meaningful only on a `choice` branch, so they are added back exactly
 * once below: excluded on `ValueTypedFieldMetadata` (the authoring type), included on
 * `BranchVariant` (a `choice` array element). They are deliberately left off every
 * shape member here, rather than set to `never` there: once a property is `never` on
 * a member, intersecting that member with a real type for the same property stays
 * `never` (TypeScript doesn't let you "undo" a `never`), so a branch could never get
 * them back.
 */
type FieldUnion<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
>
  = | { [K in ValueHoldingFieldTypes<ValueTypes>]: ValueLeafVariants<K, ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties> }[ValueHoldingFieldTypes<ValueTypes>]
    | { [K in DisplayOnlyFieldTypes<ValueTypes>]: DisplayLeafVariants<K, ExtendedFieldTypes, ExtendedProperties, TypeProperties> }[DisplayOnlyFieldTypes<ValueTypes>]
    | UntypedLeafVariant<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>
    | GroupVariant<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>
    | ChoiceVariant<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>
    | WizardVariant<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties>;

/**
 * A branch inside a `choice` array: the full recursive field union (a branch may be
 * any shape, including its own group), plus the two branch-only properties.
 */
type BranchVariant<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties,
> = FieldUnion<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties> & {
  maxOccursTotal?: number
  presenceValue?: unknown
};

/**
 * A `FieldMetadata` tree, narrowed into one discriminated union member per field
 * shape: a value-holding leaf (one variant per declared type), a display-only leaf
 * (a type whose value is `never`), a type-less leaf, a group, a choice, and a wizard.
 * Each member only offers the properties that apply to its shape; see `GetMetadataType`.
 * `TypeProperties` (from `defineMetadata().withFieldProps()`) additionally narrows
 * each value-holding or display-only leaf's extended properties to its own
 * declared entry, on top of the shared `ExtendedProperties` every member gets.
 */
export type ValueTypedFieldMetadata<
  ExtendedFieldTypes extends string,
  ExtendedProperties extends object,
  ValueTypes extends Record<string, any>,
  TypeProperties = object,
> = FieldUnion<ExtendedFieldTypes, ExtendedProperties, ValueTypes, TypeProperties> & {
  /** @deprecated Only available on a choice branch (an element inside a `choice` array). */
  maxOccursTotal?: never
  /** @deprecated Only available on a choice branch (an element inside a `choice` array). */
  presenceValue?: never
};
