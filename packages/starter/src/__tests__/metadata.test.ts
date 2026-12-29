import type { GetMetadataType } from '@bach.software/vue-dynamic-form';
import type { AllTrue, GoldenFieldProperties, GoldenSettingsProperties, GoldenSlotProperties, GoldenTypeProperties, GoldenValueTypes, KeyByKeyEquality } from './metadata.golden';
import type { StarterIconName } from '@/icons';
import type { StarterFieldProperties, StarterTypeProperties, StarterValueTypes } from '@/metadata';
import { defineMetadata } from '@bach.software/vue-dynamic-form';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { extendMetadata, starterMetadata } from '@/metadata';

type BuiltInType = keyof GoldenValueTypes;

describe('starterMetadata', () => {
  it('is a type carrier with empty runtime stubs', () => {
    const base = defineMetadata();
    expect(starterMetadata.fieldTypes).toEqual(base.fieldTypes);
    expect(starterMetadata.extendedProperties).toEqual(base.extendedProperties);
    expect(starterMetadata.slotProperties).toEqual(base.slotProperties);
    expect(starterMetadata.extendedSettingsProperties).toEqual(base.extendedSettingsProperties);
    expect(starterMetadata.valueTypes).toEqual(base.valueTypes);
    expect(starterMetadata.typeProperties).toEqual(base.typeProperties);
    expect(starterMetadata.fieldTypes).toEqual([]);
  });

  it('declares exactly the built-in field types', () => {
    expectTypeOf<keyof StarterValueTypes>().toEqualTypeOf<BuiltInType>();
    expectTypeOf<(typeof starterMetadata)['fieldTypes'][number]>().toEqualTypeOf<BuiltInType | 'default'>();
  });

  it('keeps the exact value type of every built-in field type', () => {
    expectTypeOf<KeyByKeyEquality<(typeof starterMetadata)['valueTypes'], GoldenValueTypes>>()
      .toEqualTypeOf<AllTrue<GoldenValueTypes>>();
  });

  it('types the quoted datetime-local key as a string, same as every other HTML5 mode', () => {
    expectTypeOf<StarterValueTypes['datetime-local']>().toEqualTypeOf<string>();
  });

  it('keeps the exact set and types of the extended properties', () => {
    expectTypeOf<KeyByKeyEquality<StarterFieldProperties, GoldenFieldProperties, 'iconName'>>()
      .toEqualTypeOf<AllTrue<GoldenFieldProperties, 'iconName'>>();
    expectTypeOf<KeyByKeyEquality<(typeof starterMetadata)['extendedProperties'], GoldenFieldProperties, 'iconName'>>()
      .toEqualTypeOf<AllTrue<GoldenFieldProperties, 'iconName'>>();
  });

  it('types the icon property with the starter icon registry, not the old AppIconName enum', () => {
    expectTypeOf<StarterFieldProperties['iconName']>().toEqualTypeOf<StarterIconName | undefined>();
  });

  it('keeps the exact set and types of the per-type properties', () => {
    expectTypeOf<KeyByKeyEquality<StarterTypeProperties, GoldenTypeProperties>>()
      .toEqualTypeOf<AllTrue<GoldenTypeProperties>>();
    expectTypeOf<KeyByKeyEquality<(typeof starterMetadata)['typeProperties'], GoldenTypeProperties>>()
      .toEqualTypeOf<AllTrue<GoldenTypeProperties>>();
  });

  it('flattens showStrengthBar directly onto a password field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = { name: 'password', type: 'password', showStrengthBar: true };
    expect(field.showStrengthBar).toBe(true);
  });

  it('rejects showStrengthBar on a text field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'firstName',
      type: 'text',
      // @ts-expect-error showStrengthBar only belongs on a password field
      showStrengthBar: true,
    };
    expect(field.name).toBe('firstName');
  });

  it('flattens falseAsUndefined directly onto a checkbox field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = { name: 'subscribe', type: 'checkbox', falseAsUndefined: true };
    expect(field.falseAsUndefined).toBe(true);
  });

  it('rejects falseAsUndefined on a text field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'firstName',
      type: 'text',
      // @ts-expect-error falseAsUndefined only belongs on a checkbox field
      falseAsUndefined: true,
    };
    expect(field.name).toBe('firstName');
  });

  it('flattens min/max/step directly onto a number field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = { name: 'age', type: 'number', min: 0, max: 120, step: 1 };
    expect(field.min).toBe(0);
  });

  it('rejects min/max/step on a text field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'firstName',
      type: 'text',
      // @ts-expect-error min/max/step only belong on a number field
      min: 0,
    };
    expect(field.name).toBe('firstName');
  });

  it('rejects accept on a text field', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'firstName',
      type: 'text',
      // @ts-expect-error accept only belongs on a file field
      accept: '.pdf',
    };
    expect(field.name).toBe('firstName');
  });

  it('does not offer any flattened per-type property on an unrelated type', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const withShowStrengthBar: Field = {
      name: 'title',
      type: 'heading',
      // @ts-expect-error showStrengthBar does not belong on a heading field
      showStrengthBar: true,
    };
    const withFalseAsUndefined: Field = {
      name: 'title',
      type: 'heading',
      // @ts-expect-error falseAsUndefined does not belong on a heading field
      falseAsUndefined: true,
    };
    const withMin: Field = {
      name: 'title',
      type: 'heading',
      // @ts-expect-error min does not belong on a heading field
      min: 0,
    };
    const withAccept: Field = {
      name: 'title',
      type: 'heading',
      // @ts-expect-error accept does not belong on a heading field
      accept: '.pdf',
    };
    expect([withShowStrengthBar, withFalseAsUndefined, withMin, withAccept].every(f => f.name === 'title')).toBe(true);
  });

  it('keeps the date bag nested and untouched', () => {
    expectTypeOf<KeyByKeyEquality<StarterFieldProperties['date'], GoldenFieldProperties['date']>>()
      .toEqualTypeOf<AllTrue<GoldenFieldProperties['date']>>();
    expectTypeOf<'date' extends keyof (typeof starterMetadata)['typeProperties'] ? true : false>().toEqualTypeOf<false>();
  });

  it('keeps the exact set and types of the slot and settings properties', () => {
    expectTypeOf<(typeof starterMetadata)['slotProperties']>().toEqualTypeOf<GoldenSlotProperties>();
    expectTypeOf<(typeof starterMetadata)['extendedSettingsProperties']>().toEqualTypeOf<GoldenSettingsProperties>();
  });

  it('types field metadata with the extended properties', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'country',
      description: 'Pick your country',
      options: [{ key: 'nl', value: 'Netherlands' }],
      colSpan: 2,
    };
    expect(field.colSpan).toBe(2);

    const invalid: Field = {
      name: 'country',
      // @ts-expect-error colSpan only accepts a column count or 'full'
      colSpan: true,
    };
    expect(invalid.name).toBe('country');
  });

  it('compiles a textarea field with no extendMetadata wrapper', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = { name: 'bio', type: 'textarea', fieldOptions: { label: 'Bio' } };
    expect(field.type).toBe('textarea');
  });

  it('adds no rows/sizing group property for textarea', () => {
    expectTypeOf<'textarea' extends keyof StarterFieldProperties ? true : false>().toEqualTypeOf<false>();
  });

  it('compiles a radio field with no extendMetadata wrapper, reusing the root options property', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'contactMethod',
      type: 'radio',
      fieldOptions: { label: 'How should we contact you?' },
      options: [{ key: 'email', value: 'Email' }, { key: 'phone', value: 'Phone' }],
    };
    expect(field.type).toBe('radio');
  });

  it('adds no StarterFieldProperties group for radio: it reuses the existing root options property', () => {
    expectTypeOf<'radio' extends keyof StarterFieldProperties ? true : false>().toEqualTypeOf<false>();
  });

  it('compiles a file field with no extendMetadata wrapper', () => {
    type Field = GetMetadataType<typeof starterMetadata>;

    const field: Field = {
      name: 'resume',
      type: 'file',
      fieldOptions: { label: 'Resume' },
      accept: '.pdf,.doc,.docx',
    };
    expect(field.type).toBe('file');
  });

  it('types the file value as File | undefined', () => {
    expectTypeOf<StarterValueTypes['file']>().toEqualTypeOf<File | undefined>();
  });
});

describe('extendMetadata', () => {
  describe('adding a type and a property', () => {
    type Ext = ReturnType<typeof extendMetadata<{ richText: string }, { toolbar?: boolean }>>;
    type Values = Ext['valueTypes'];

    it('adds the new value type', () => {
      expectTypeOf<Values['richText']>().toEqualTypeOf<string>();
      expectTypeOf<Ext['fieldTypes'][number]>().toEqualTypeOf<BuiltInType | 'richText' | 'default'>();
    });

    it('keeps every built-in value type unchanged', () => {
      expectTypeOf<KeyByKeyEquality<Values, GoldenValueTypes>>().toEqualTypeOf<AllTrue<GoldenValueTypes>>();
    });

    it('adds the new property and keeps the built-in properties', () => {
      expectTypeOf<Ext['extendedProperties']['toolbar']>().toEqualTypeOf<boolean | undefined>();
      expectTypeOf<Ext['extendedProperties']['description']>().toEqualTypeOf<string | undefined>();
      expectTypeOf<KeyByKeyEquality<Ext['extendedProperties'], GoldenFieldProperties, 'iconName'>>()
        .toEqualTypeOf<AllTrue<GoldenFieldProperties, 'iconName'>>();
    });

    it('types field metadata with the added property', () => {
      type Field = GetMetadataType<Ext>;
      const field: Field = { name: 'body', toolbar: true, description: 'Body' };
      expect(field.toolbar).toBe(true);
    });
  });

  describe('when the consumer redefines a built-in key', () => {
    type Ext = ReturnType<typeof extendMetadata<{ text: { doc: string } }, { description?: number }>>;
    type Values = Ext['valueTypes'];
    type Properties = Ext['extendedProperties'];

    it('replaces the value type instead of intersecting with it', () => {
      expectTypeOf<Values['text']>().toEqualTypeOf<{ doc: string }>();

      // @ts-expect-error a string is not the redefined value type
      const notTheDoc: Values['text'] = 'abc';
      expect(notTheDoc).toBe('abc');
    });

    it('replaces the property type instead of intersecting with it', () => {
      expectTypeOf<Properties['description']>().toEqualTypeOf<number | undefined>();
    });

    it('leaves every other built-in key unchanged', () => {
      expectTypeOf<KeyByKeyEquality<Values, GoldenValueTypes, 'text'>>().toEqualTypeOf<AllTrue<GoldenValueTypes, 'text'>>();
      expectTypeOf<KeyByKeyEquality<Properties, GoldenFieldProperties, 'description' | 'iconName'>>()
        .toEqualTypeOf<AllTrue<GoldenFieldProperties, 'description' | 'iconName'>>();
    });
  });

  describe('when the consumer redefines one of the new HTML5 mode keys', () => {
    type Ext = ReturnType<typeof extendMetadata<{ number: { raw: string } }>>;
    type Values = Ext['valueTypes'];

    it('replaces the value type instead of intersecting with it', () => {
      expectTypeOf<Values['number']>().toEqualTypeOf<{ raw: string }>();
    });

    it('leaves every other built-in key unchanged', () => {
      expectTypeOf<KeyByKeyEquality<Values, GoldenValueTypes, 'number'>>().toEqualTypeOf<AllTrue<GoldenValueTypes, 'number'>>();
    });
  });

  describe('when the consumer adds their own per-type property to a built-in type', () => {
    type Ext = ReturnType<typeof extendMetadata<object, object, object, object, { password: { showStrengthBar?: boolean, confirmLabel?: string } }>>;
    type Field = GetMetadataType<Ext>;

    it('offers the new per-type property', () => {
      const field: Field = { name: 'password', type: 'password', confirmLabel: 'Confirm' };
      expect(field.confirmLabel).toBe('Confirm');
    });

    it('replaces the whole built-in bag for that type, not a deep merge', () => {
      // showStrengthBar was re-listed above, so it still compiles; checkbox/number/file are untouched.
      const field: Field = { name: 'password', type: 'password', showStrengthBar: true };
      expect(field.showStrengthBar).toBe(true);
    });

    it('leaves every other built-in type\'s per-type properties unchanged', () => {
      const checkboxField: Field = { name: 'subscribe', type: 'checkbox', falseAsUndefined: true };
      const numberField: Field = { name: 'age', type: 'number', min: 0 };
      const fileField: Field = { name: 'resume', type: 'file', accept: '.pdf' };
      expect(checkboxField.falseAsUndefined).toBe(true);
      expect(numberField.min).toBe(0);
      expect(fileField.accept).toBe('.pdf');
    });
  });

  describe('the per-type property map keys (ExtraTypeProperties)', () => {
    it('rejects a key that is not a built-in or added field type, or \'default\'', () => {
      // @ts-expect-error 'bogus' is not a built-in or added field type
      extendMetadata<object, object, object, object, { bogus: { show?: boolean } }>();
    });

    it('rejects a per-type map where one key is valid and a sibling key is a typo', () => {
      // @ts-expect-error 'passwrd' is a typo of 'password', not a declared field type
      extendMetadata<object, object, object, object, { password: { showStrengthBar?: boolean }, passwrd: { showStrengthBar?: boolean } }>();
    });

    it('flags a key for a type that is declared in neither the built-in nor the added value types, as if it had since been removed', () => {
      // @ts-expect-error 'richText' is not a built-in type and was not added via the first generic here
      extendMetadata<object, object, object, object, { richText: { toolbar?: boolean } }>();
    });
  });

  describe('when the consumer declares per-type properties for a type they themselves add', () => {
    type Ext = ReturnType<typeof extendMetadata<{ rating: number }, object, object, object, { rating: { maxRating?: number } }>>;
    type Field = GetMetadataType<Ext>;

    it('offers the declared per-type property on the added type', () => {
      const field: Field = { name: 'satisfaction', type: 'rating', maxRating: 5 };
      expect(field.maxRating).toBe(5);
    });

    it('rejects the property on an unrelated built-in type', () => {
      const field: Field = {
        name: 'firstName',
        type: 'text',
        // @ts-expect-error maxRating only belongs on the added rating type
        maxRating: 5,
      };
      expect(field.name).toBe('firstName');
    });
  });

  describe('when the consumer does not re-list a built-in per-type property', () => {
    type Ext = ReturnType<typeof extendMetadata<object, object, object, object, { password: { confirmLabel?: string } }>>;
    type Field = GetMetadataType<Ext>;

    it('drops the property that was not re-declared (key-level replacement, not a deep merge)', () => {
      const field: Field = {
        name: 'password',
        type: 'password',
        // @ts-expect-error showStrengthBar was not re-listed, so the replaced bag no longer offers it
        showStrengthBar: true,
      };
      expect(field.name).toBe('password');
    });
  });

  it('merges slot and settings properties, consumer wins, built-ins survive', () => {
    type Ext = ReturnType<typeof extendMetadata<object, object, { mySlot?: unknown }, { mySetting?: unknown }>>;

    expectTypeOf<Ext['slotProperties']['mySlot']>().toEqualTypeOf<unknown>();
    expectTypeOf<Ext['slotProperties']['gotoStep']>().toEqualTypeOf<(typeof starterMetadata)['slotProperties']['gotoStep']>();
    expectTypeOf<Ext['extendedSettingsProperties']['mySetting']>().toEqualTypeOf<unknown>();
    expectTypeOf<Ext['extendedSettingsProperties']['showRequiredOrOptional']>()
      .toEqualTypeOf<(typeof starterMetadata)['extendedSettingsProperties']['showRequiredOrOptional']>();
  });

  it('is equivalent to the built-in catalogue without generics, across all five generics', () => {
    const ext = extendMetadata();
    type Ext = typeof ext;

    expect(ext.fieldTypes).toEqual([]);
    expectTypeOf<KeyByKeyEquality<Ext['valueTypes'], GoldenValueTypes>>().toEqualTypeOf<AllTrue<GoldenValueTypes>>();
    expectTypeOf<KeyByKeyEquality<Ext['extendedProperties'], GoldenFieldProperties, 'iconName'>>()
      .toEqualTypeOf<AllTrue<GoldenFieldProperties, 'iconName'>>();
    expectTypeOf<KeyByKeyEquality<Ext['typeProperties'], GoldenTypeProperties>>()
      .toEqualTypeOf<AllTrue<GoldenTypeProperties>>();
    expectTypeOf<Ext['slotProperties']>().toExtend<(typeof starterMetadata)['slotProperties']>();
    expectTypeOf<(typeof starterMetadata)['slotProperties']>().toExtend<Ext['slotProperties']>();
    expectTypeOf<Ext['extendedSettingsProperties']>().toExtend<(typeof starterMetadata)['extendedSettingsProperties']>();
    expectTypeOf<(typeof starterMetadata)['extendedSettingsProperties']>().toExtend<Ext['extendedSettingsProperties']>();
  });

  describe('at runtime', () => {
    it('returns the same empty stubs as defineMetadata', () => {
      const base = defineMetadata();
      for (const config of [extendMetadata(), extendMetadata<{ a: string }>()]) {
        expect(config.fieldTypes).toEqual(base.fieldTypes);
        expect(config.extendedProperties).toEqual(base.extendedProperties);
        expect(config.slotProperties).toEqual(base.slotProperties);
        expect(config.extendedSettingsProperties).toEqual(base.extendedSettingsProperties);
        expect(config.valueTypes).toEqual(base.valueTypes);
        expect(config.typeProperties).toEqual(base.typeProperties);
      }
      expect(extendMetadata<{ a: string }>().fieldTypes).toEqual([]);
    });

    it('returns a fresh object per call', () => {
      expect(extendMetadata()).not.toBe(extendMetadata());
    });
  });
});
