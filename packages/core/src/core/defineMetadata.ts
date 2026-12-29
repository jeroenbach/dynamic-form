/**
 * Creates a typed metadata configuration for use with `DynamicFormTemplate`.
 *
 * The returned object is a pure type carrier — its runtime values are empty stubs.
 * TypeScript uses it to infer slot names, `fieldContext.value` types, extended field properties,
 * and the shape of `slotProps`. A `default` field type is always injected automatically.
 *
 * @typeParam FieldValueTypes - Map of field type names to their `fieldContext.value` types.
 *   Use `never` for display-only types (headings, separators) that hold no value.
 * @typeParam ExtendedFieldProperties - Extra properties merged into every `FieldMetadata` object.
 * @typeParam SlotProperties - Shape of `slotProps` passed from parent slots to child slots.
 * @typeParam ExtendedSettingsProperties - Extra properties merged into `Settings` object.
 * @example
 * const config = defineMetadata<
 *   {
 *     text: string;
 *     checkbox: boolean;
 *     age: number;
 *     address: { street: string; city: string };
 *     heading: never;
 *   },
 *   {
 *     // This will add a label and options property to each field's metadata
 *     label?: string;
 *     options?: Array<{ key: string; value: string }>;
 *   },
 *   {
 *     // This will add allow you to pass hideLabel and depth through the slots
 *     hideLabel?: boolean;
 *     depth?: number;
 *   },
 *   {
 *     // This will add a showOptionalOrRequired property to the settings object
 *     showOptionalOrRequired?: 'optional' | 'required';
 *   }
 * >();
 */
export function defineMetadata<
  const FieldValueTypes extends Record<string, any>,
  ExtendedFieldProperties extends object = object,
  SlotProperties extends object = object,
  ExtendedSettingsProperties extends object = object,
>() {
  type IncludeFields = 'default';

  type FieldTypeMetadata
    = | keyof FieldValueTypes
      | IncludeFields;

  // Value types are directly from the generic parameter, default is always included and always a string
  type ValueTypeMap = FieldValueTypes & {
    default: string
  };

  /**
   * Declares which extended properties belong to which field type name, once per
   * type. A field of a declared type then only offers its own entry's properties
   * (plus the shared `ExtendedFieldProperties`); a field of a different type does
   * not see them, and setting one on the wrong type is a compile error.
   *
   * `P`'s keys are checked against every declared field type name plus `'default'`.
   * An unknown or stale key (e.g. a type later renamed or removed from
   * `FieldValueTypes`) is a compile error at the call site, not a silent no-op:
   * the constraint requires every key of `P` to be one of those names, exactly,
   * not merely "some of them".
   *
   * @example
   * const config = defineMetadata<{ text: string, password: string }>()
   *   .withFieldProps<{ password: { showStrengthBar?: boolean } }>();
   * // a `password` field offers `showStrengthBar`; a `text` field does not
   */
  function withFieldProps<
    P extends Partial<Record<keyof FieldValueTypes | 'default', object>> & { [K in Exclude<keyof P, keyof FieldValueTypes | 'default'>]: never },
  >() {
    return {
      fieldTypes: Object.keys({} as FieldValueTypes) as unknown as readonly FieldTypeMetadata[],
      extendedProperties: {} as ExtendedFieldProperties,
      slotProperties: {} as SlotProperties,
      extendedSettingsProperties: {} as ExtendedSettingsProperties,
      valueTypes: {} as ValueTypeMap,
      typeProperties: {} as P,
    };
  }

  return {
    fieldTypes: Object.keys({} as FieldValueTypes) as unknown as readonly FieldTypeMetadata[],
    extendedProperties: {} as ExtendedFieldProperties,
    slotProperties: {} as SlotProperties,
    extendedSettingsProperties: {} as ExtendedSettingsProperties,
    valueTypes: {} as ValueTypeMap,
    /** Empty until `withFieldProps()` is chained; see `withFieldProps()` below. */
    typeProperties: {} as object,
    withFieldProps,
  };
}
