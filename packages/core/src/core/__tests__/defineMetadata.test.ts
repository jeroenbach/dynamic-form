import { describe, expectTypeOf, it } from 'vitest';
import { defineMetadata } from '@/core/defineMetadata';

describe('defineMetadata', () => {
  it('keeps every existing defineMetadata call compiling unchanged when withFieldProps is never chained', () => {
    const config = defineMetadata<
      { text: string, password: string },
      { label?: string }
    >();

    expectTypeOf(config.fieldTypes).toEqualTypeOf<readonly ('text' | 'password' | 'default')[]>();
    expectTypeOf(config.extendedProperties).toEqualTypeOf<{ label?: string }>();
  });

  it('defaults typeProperties to an empty object shape when withFieldProps is not called', () => {
    const config = defineMetadata<
      { text: string, password: string },
      { label?: string }
    >();

    expectTypeOf(config.typeProperties).toEqualTypeOf<object>();
  });

  it('adds a typeProperties field when withFieldProps is chained, typed to the declared per-type map', () => {
    const config = defineMetadata<
      { text: string, password: string },
      { label?: string }
    >().withFieldProps<{ password: { showStrengthBar?: boolean } }>();

    expectTypeOf(config.typeProperties).toEqualTypeOf<{ password: { showStrengthBar?: boolean } }>();
  });

  it('preserves fieldTypes, extendedProperties, slotProperties and extendedSettingsProperties after chaining', () => {
    const config = defineMetadata<
      { text: string, password: string },
      { label?: string },
      { hideLabel?: boolean },
      { showOptionalOrRequired?: 'optional' | 'required' }
    >().withFieldProps<{ password: { showStrengthBar?: boolean } }>();

    expectTypeOf(config.fieldTypes).toEqualTypeOf<readonly ('text' | 'password' | 'default')[]>();
    expectTypeOf(config.extendedProperties).toEqualTypeOf<{ label?: string }>();
    expectTypeOf(config.slotProperties).toEqualTypeOf<{ hideLabel?: boolean }>();
    expectTypeOf(config.extendedSettingsProperties).toEqualTypeOf<{ showOptionalOrRequired?: 'optional' | 'required' }>();
  });

  it('type-checks an empty object passed to withFieldProps, behaving like it was never called', () => {
    const config = defineMetadata<
      { text: string, password: string }
    >().withFieldProps<object>();

    expectTypeOf(config.typeProperties).toEqualTypeOf<object>();
  });

  it('rejects a withFieldProps map containing a key that is not a declared field type or \'default\'', () => {
    const config = defineMetadata<{ text: string, password: string }>();

    // @ts-expect-error 'bogus' is not a declared field type or 'default'
    config.withFieldProps<{ bogus: { showStrengthBar?: boolean } }>();
  });

  it('rejects a withFieldProps map where one key is valid and a sibling key is a typo', () => {
    const config = defineMetadata<{ text: string, password: string }>();

    // @ts-expect-error 'passwrd' is a typo of 'password', not a declared field type
    config.withFieldProps<{ password: { showStrengthBar?: boolean }, passwrd: { showStrengthBar?: boolean } }>();
  });

  it('flags a stale key still present in withFieldProps after its type is removed from FieldValueTypes', () => {
    const configWithoutPassword = defineMetadata<{ text: string }>();

    // @ts-expect-error 'password' was removed from FieldValueTypes, so it is now a stale key
    configWithoutPassword.withFieldProps<{ password: { showStrengthBar?: boolean } }>();
  });

  it('still type-checks a withFieldProps map declared as an interface, unlike FieldValueTypes/ExtendedFieldProperties', () => {
    const config = defineMetadata<{ text: string, password: string }>();

    interface PasswordProps {
      password: { showStrengthBar?: boolean }
    }

    // The exact-keys constraint's valid key set (`keyof FieldValueTypes | 'default'`) is a
    // finite literal union, not a generic string index signature, so TypeScript's
    // "interface has no index signature" rejection (which does apply to the generic
    // string-keyed `FieldValueTypes`/`ExtendedFieldProperties` parameters) does not apply
    // here: an interface type-checks exactly like a type alias. Still prefer a type alias
    // or inline object type by convention, matching every other defineMetadata generic.
    const typed = config.withFieldProps<PasswordProps>();

    expectTypeOf(typed.typeProperties).toEqualTypeOf<PasswordProps>();
  });
});
