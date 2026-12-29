import type { Ref } from 'vue';
import type { ComputedPropsFieldOf, FieldMetadata, ReadOnlyFieldOf } from '@/types/FieldMetadata';
import type { GetMetadataType } from '@/types/GetMetadataType';
import type { InternalFieldMetadata } from '@/types/InternalFieldMetadata';
import { describe, expectTypeOf, it } from 'vitest';
import { defineMetadata } from '@/core/defineMetadata';
import { mapEachMetadataItem } from '@/utils/mapEachMetadataItem';

const config = defineMetadata<
  {
    text: string
    age: number
    checkbox: boolean
    heading: never
  },
  { label?: string }
>();

type Metadata = GetMetadataType<typeof config>;

describe('getMetadataType', () => {
  it('carries the declared value types on the configuration object', () => {
    expectTypeOf(config.valueTypes.text).toEqualTypeOf<string>();
    expectTypeOf(config.valueTypes.age).toEqualTypeOf<number>();
    expectTypeOf(config.valueTypes.default).toEqualTypeOf<string>();
  });

  it('types the computedProps fieldValue from the declared value type', () => {
    const metadata: Metadata[] = [
      {
        name: 'firstName',
        type: 'text',
        computedProps: [(_field, value) => {
          expectTypeOf(value).toEqualTypeOf<Ref<string | undefined>>();
        }],
      },
      {
        name: 'years',
        type: 'age',
        computedProps: [(_field, value) => {
          expectTypeOf(value).toEqualTypeOf<Ref<number | undefined>>();
        }],
      },
    ];

    expectTypeOf(metadata).toBeArray();
  });

  it('widens the fieldValue to a list when maxOccurs is set', () => {
    const metadata: Metadata = {
      name: 'emails',
      type: 'text',
      maxOccurs: 5,
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<string | string[] | undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('widens the fieldValue even for maxOccurs 1, since a type cannot compare numbers', () => {
    // The engine only repeats a field when maxOccurs is greater than 1, but the
    // type widens for any set maxOccurs. Leave it unset to keep the single form.
    const metadata: Metadata = {
      name: 'email',
      type: 'text',
      maxOccurs: 1,
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<string | string[] | undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps the fieldValue unknown on a node without a type', () => {
    const metadata: Metadata = {
      name: 'person',
      children: [{ name: 'firstName', type: 'text' }],
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<unknown>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps the declared value type on a complex type with attributes', () => {
    // The engine stores a complex type's own value at a nested value property,
    // so the field still holds the declared scalar.
    const metadata: Metadata = {
      name: 'verifiedEmail',
      type: 'text',
      attributes: [{ name: 'verified', type: 'checkbox' }],
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<string | undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('gives a display-only (never) type no usable value', () => {
    const metadata: Metadata = {
      name: 'title',
      type: 'heading',
      computedProps: [(_field, value) => {
        expectTypeOf(value).toEqualTypeOf<Ref<undefined>>();
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('checks writes to the fieldValue against the declared value type', () => {
    const metadata: Metadata = {
      name: 'years',
      type: 'age',
      computedProps: [(_field, value) => {
        value.value = 42;
        value.value = undefined;
        // @ts-expect-error a string is not a valid age value
        value.value = 'not a number';
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps the declared field types and extended properties on the field parameter', () => {
    const metadata: Metadata = {
      name: 'firstName',
      type: 'text',
      computedProps: [(field) => {
        expectTypeOf(field.type).toEqualTypeOf<'text' | 'age' | 'checkbox' | 'heading' | 'default' | undefined>();
        expectTypeOf(field.label).toEqualTypeOf<string | undefined>();
        // @ts-expect-error 'txet' is not a declared field type
        field.type = 'txet';
      }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('keeps a required extended property required on the field parameter', () => {
    const strictConfig = defineMetadata<{ text: string }, { label: string }>();
    expectTypeOf(strictConfig.extendedProperties).toEqualTypeOf<{ label: string }>();

    const metadata: GetMetadataType<typeof strictConfig>[] = [
      {
        name: 'firstName',
        type: 'text',
        label: 'First name',
        computedProps: [(field, value) => {
          field.label = value.value ?? '';
          // @ts-expect-error label is required and cannot be unset
          field.label = undefined;
        }],
      },
    ];

    const base: FieldMetadata[] = metadata;

    expectTypeOf(base).toBeArray();
  });

  it('stays assignable to a plain FieldMetadata prop, like a wrapper component declares', () => {
    const metadata: Metadata[] = [
      {
        name: 'firstName',
        children: [{ name: 'inner', type: 'checkbox' }],
        computedProps: [(field, value) => {
          field.label = value.value as string | undefined;
        }],
      },
    ];

    const base: FieldMetadata[] = metadata;

    expectTypeOf(base).toBeArray();
  });

  it('rejects a value-holding leaf that also declares children', () => {
    // @ts-expect-error a leaf with a value-holding type cannot carry children
    const metadata: Metadata = { name: 'firstName', type: 'text', children: [{ name: 'inner', type: 'checkbox' }] };

    expectTypeOf(metadata).toBeObject();
  });

  it('round-trips through mapEachMetadataItem without losing the typed tree', () => {
    const metadata: Metadata[] = [
      { name: 'firstName', type: 'text' },
      { name: 'person', children: [{ name: 'years', type: 'age' }] },
    ];

    const mapped = mapEachMetadataItem(metadata, item => item);
    expectTypeOf(mapped).toEqualTypeOf<Metadata[]>();

    const collected: Metadata[] = [];
    mapEachMetadataItem(metadata, (item) => {
      collected.push(item);
      return item;
    });

    expectTypeOf(collected).toEqualTypeOf<Metadata[]>();
  });

  it('still provides the extended properties and rejects unknown field types', () => {
    const metadata: Metadata = {
      name: 'firstName',
      type: 'text',
      label: 'First name',
    };

    // @ts-expect-error 'bogus' is not a declared field type
    const invalid: Metadata = { name: 'x', type: 'bogus' };

    expectTypeOf(metadata).toBeObject();
    expectTypeOf(invalid).toBeObject();
  });

  it('keeps InternalFieldMetadata exposing restriction, children, choice and displayOrder on the union', () => {
    type Internal = InternalFieldMetadata<Metadata>;

    expectTypeOf<Internal>().toHaveProperty('restriction');
    expectTypeOf<Internal>().toHaveProperty('children');
    expectTypeOf<Internal>().toHaveProperty('choice');
    expectTypeOf<Internal>().toHaveProperty('displayOrder');
  });

  it('resolves ComputedPropsFieldOf/ReadOnlyFieldOf to the widened member view, not a per-member narrowed one', () => {
    expectTypeOf<ComputedPropsFieldOf<Metadata>['type']>().toEqualTypeOf<'default' | 'text' | 'age' | 'checkbox' | 'heading' | undefined>();

    function typeCheckOnly(thisField: ComputedPropsFieldOf<Metadata>, childFields: Ref<ReadOnlyFieldOf<Metadata>[]>) {
      // @ts-expect-error wizard is excluded from ComputedPropsFieldType
      thisField.wizard = true;
      // @ts-expect-error explicitChoiceSelection is excluded from ComputedPropsFieldType
      thisField.explicitChoiceSelection = true;
      // @ts-expect-error displayOrder is excluded from ComputedPropsFieldType
      thisField.displayOrder = 'added';
      void childFields.value.length;
    }

    expectTypeOf(typeCheckOnly).toBeFunction();
  });
});

describe('shape narrowing (leaf/group/choice/wizard)', () => {
  it('offers restriction, validation, attributes and isComplexType on a value-holding leaf', () => {
    const metadata: Metadata = {
      name: 'phone',
      type: 'text',
      restriction: { pattern: '^\\+?[0-9 ]+$' },
      validation: () => true,
      isComplexType: true,
      attributes: [{ name: 'certainty', type: 'checkbox' }],
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('rejects children, choice, explicitChoiceSelection, preserveOrder and wizard on a value-holding leaf', () => {
    // @ts-expect-error children not allowed on a value-holding leaf
    const withChildren: Metadata = { name: 'a', type: 'text', children: [] };
    // @ts-expect-error choice not allowed on a value-holding leaf
    const withChoice: Metadata = { name: 'b', type: 'text', choice: [] };
    // @ts-expect-error explicitChoiceSelection not allowed on a leaf
    const withExplicitChoiceSelection: Metadata = { name: 'c', type: 'text', explicitChoiceSelection: true };
    // @ts-expect-error preserveOrder not allowed on a leaf
    const withPreserveOrder: Metadata = { name: 'd', type: 'text', preserveOrder: true };
    // @ts-expect-error wizard not allowed on a leaf
    const withWizard: Metadata = { name: 'e', type: 'text', wizard: true };
    // @ts-expect-error displayOrder (choice-only) not allowed on a leaf
    const withDisplayOrder: Metadata = { name: 'f', type: 'text', displayOrder: 'added' };

    expectTypeOf(withChildren).toBeObject();
    expectTypeOf(withChoice).toBeObject();
    expectTypeOf(withExplicitChoiceSelection).toBeObject();
    expectTypeOf(withPreserveOrder).toBeObject();
    expectTypeOf(withWizard).toBeObject();
    expectTypeOf(withDisplayOrder).toBeObject();
  });

  it('rejects restriction and validation on a display-only (never) leaf, plus attributes', () => {
    // @ts-expect-error restriction not allowed on a display-only leaf
    const withRestriction: Metadata = { name: 'g', type: 'heading', restriction: { maxLength: 1 } };
    // @ts-expect-error attributes not allowed on a display-only leaf
    const withAttributes: Metadata = { name: 'h', type: 'heading', attributes: [{ name: 'x', type: 'text' }] };

    expectTypeOf(withRestriction).toBeObject();
    expectTypeOf(withAttributes).toBeObject();
  });

  it('offers children on a group, with or without a display-only type, but rejects restriction/validation/choice', () => {
    const untypedGroup: Metadata = { name: 'address', children: [{ name: 'city', type: 'text' }] };
    const typedGroup: Metadata = { name: 'section', type: 'heading', children: [{ name: 'city', type: 'text' }] };

    // @ts-expect-error restriction not allowed on a group
    const withRestriction: Metadata = { name: 'i', children: [], restriction: { minLength: 1 } };
    // @ts-expect-error a choice-only prop is not allowed on a group
    const withDisplayOrder: Metadata = { name: 'j', children: [], displayOrder: 'added' };

    expectTypeOf(untypedGroup).toBeObject();
    expectTypeOf(typedGroup).toBeObject();
    expectTypeOf(withRestriction).toBeObject();
    expectTypeOf(withDisplayOrder).toBeObject();
  });

  it('offers explicitChoiceSelection/displayOrder/preserveOrder only on a choice, and rejects restriction there', () => {
    const choice: Metadata = {
      name: 'notification',
      type: 'heading',
      explicitChoiceSelection: true,
      displayOrder: 'added',
      preserveOrder: true,
      choice: [
        { name: 'email', type: 'text' },
      ],
    };

    // @ts-expect-error restriction not allowed on a choice node itself
    const withRestriction: Metadata = { name: 'k', choice: [{ name: 'email', type: 'text' }], restriction: { minLength: 1 } };

    expectTypeOf(choice).toBeObject();
    expectTypeOf(withRestriction).toBeObject();
  });

  it('offers maxOccursTotal/presenceValue only on a choice branch', () => {
    const choice: Metadata = {
      name: 'notification',
      choice: [
        { name: 'webhook', type: 'text', maxOccurs: 5, maxOccursTotal: 1 },
        { name: 'none', type: 'text', presenceValue: true },
      ],
    };

    // @ts-expect-error maxOccursTotal only exists on a choice branch
    const outsideChoice: Metadata = { name: 'l', type: 'text', maxOccursTotal: 1 };

    expectTypeOf(choice).toBeObject();
    expectTypeOf(outsideChoice).toBeObject();
  });

  it('type-checks a wizard with page children, with a co-declared choice or maxOccurs still assignable', () => {
    const wizard: Metadata = {
      name: 'signup',
      wizard: true,
      children: [
        { name: 'step1', type: 'heading', children: [{ name: 'password', type: 'text' }] },
      ],
    };

    // The engine ignores a co-declared choice/maxOccurs on a wizard with a dev-mode warning
    // instead of rejecting it, so there is no type-level guard against that combination here.
    const wizardWithChoice: Metadata = { name: 'a', wizard: true, choice: [{ name: 'x', type: 'text' }], children: [] };
    const wizardWithMaxOccurs: Metadata = { name: 'b', wizard: true, maxOccurs: 2, children: [] };

    expectTypeOf(wizard).toBeObject();
    expectTypeOf(wizardWithChoice).toBeObject();
    expectTypeOf(wizardWithMaxOccurs).toBeObject();
  });
});

describe('real catalogue shapes (grid/heading/choice/wizard/complex-type/branch/default)', () => {
  // A replica of a real starter-style catalogue covering every shape at once. Per-type
  // confinement of extended properties (restricting a property to only one declared type,
  // via withFieldProps()) is covered separately below; every extra property here is a
  // common extended property instead, available on every type.
  const _catalogueConfig = defineMetadata<
    {
      default: string
      text: string
      select: string
      password: string
      heading: never
      grid: never
      wizardSummaryPage: never
    },
    {
      label?: string
      description?: string
      hide?: boolean
      array?: { itemName?: string, addButtonText?: string }
      placeholder?: string
      suffix?: string
      options?: { key: string, value: string }[]
      showStrengthBar?: boolean
      columns?: 1 | 2 | 3 | 4 | 5 | 6
      confirmation?: string
    }
  >();

  type CatalogueMetadata = GetMetadataType<typeof _catalogueConfig>;

  it('type-checks every real catalogue shape', () => {
    const realShapes = [
      // (a) grid container: display-only type with children and its own common prop
      {
        type: 'grid',
        name: 'row',
        columns: 2,
        children: [
          { type: 'text', name: 'firstName', label: 'First name', placeholder: 'John' },
          { type: 'text', name: 'lastName', label: 'Last name' },
        ],
      },

      // (b) repeatable heading section: display-only type, maxOccurs, children, array texts
      {
        type: 'heading',
        name: 'contacts',
        label: 'Contacts',
        minOccurs: 1,
        maxOccurs: 3,
        array: { itemName: 'contact' },
        children: [
          { type: 'text', name: 'email', label: 'Email' },
        ],
      },

      // (c) typed choice node: display-only type carrying the choice
      {
        type: 'heading',
        name: 'notification',
        label: 'How should we notify you?',
        choice: [
          { type: 'text', name: 'email', label: 'Email' },
          // (f) branch with branch-only props, repeatable
          { type: 'text', name: 'webhook', label: 'Webhook', maxOccurs: 5, maxOccursTotal: 1 },
          // (f) sibling branch that is a group with children
          { name: 'postal', label: 'Postal mail', children: [
            { type: 'text', name: 'street', label: 'Street' },
          ] },
          { type: 'select', name: 'none', label: 'No notifications', presenceValue: true },
        ],
        explicitChoiceSelection: true,
        displayOrder: 'added',
        preserveOrder: true,
      },

      // (d) wizard with page children, last page a display-only summary leaf
      {
        wizard: true,
        name: 'signup',
        children: [
          { type: 'heading', name: 'step1', label: 'Account', children: [
            { type: 'password', name: 'password', label: 'Password', showStrengthBar: true },
          ] },
          { type: 'wizardSummaryPage', name: 'review', label: 'Review', confirmation: 'All good?' },
        ],
      },

      // (e) complex-type leaf: value-holding with attributes
      {
        type: 'text',
        name: 'phone',
        label: 'Phone',
        isComplexType: true,
        restriction: { pattern: '^\\+?[0-9 ]+$' },
        attributes: [
          { type: 'select', name: 'certainty', label: 'Certainty', options: [{ key: 'v', value: 'verified' }] },
        ],
      },

      // (g) injected default type, and a type-less leaf
      { type: 'default', name: 'nickname', label: 'Nickname' },
      { name: 'untyped', label: 'Untyped leaf', restriction: { maxLength: 10 } },

      // plain untyped group still works
      { name: 'address', label: 'Address', children: [
        { type: 'text', name: 'city', label: 'City' },
      ] },
    ] satisfies CatalogueMetadata[];

    expectTypeOf(realShapes).toBeArray();
  });

  it('rejects every mistake the real catalogue shapes rule out', () => {
    const mistakes = [
      // @ts-expect-error a value-holding type cannot be a container
      { type: 'text', name: 'b', children: [] },
      // @ts-expect-error a display-only leaf cannot carry a restriction
      { type: 'heading', name: 'c', restriction: { maxLength: 1 } },
      // @ts-expect-error a plain group cannot carry a restriction
      { name: 'd', children: [], restriction: { minLength: 1 } },
      // @ts-expect-error displayOrder only exists on a choice node
      { type: 'text', name: 'e', displayOrder: 'added' },
      // @ts-expect-error maxOccursTotal only exists on a choice branch
      { type: 'text', name: 'f', maxOccursTotal: 1 },
    ] satisfies CatalogueMetadata[];

    expectTypeOf(mistakes).toBeArray();
  });
});

describe('per-type extended properties (withFieldProps)', () => {
  const config = defineMetadata<
    { text: string, password: string },
    { label?: string }
  >().withFieldProps<{ password: { showStrengthBar?: boolean } }>();

  type Metadata = GetMetadataType<typeof config>;

  it('carries the declared per-type properties on the configuration object', () => {
    expectTypeOf(config.typeProperties).toEqualTypeOf<{ password: { showStrengthBar?: boolean } }>();
  });

  it('offers a declared type\'s per-type properties on a field of that type', () => {
    const metadata: Metadata = {
      name: 'password',
      type: 'password',
      showStrengthBar: true,
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('rejects a declared per-type property on a field of a different declared type', () => {
    // @ts-expect-error showStrengthBar only belongs to the password type
    const metadata: Metadata = { name: 'username', type: 'text', showStrengthBar: true };

    expectTypeOf(metadata).toBeObject();
  });

  it('still offers the shared common properties on a type with no withFieldProps entry', () => {
    const metadata: Metadata = { name: 'username', type: 'text', label: 'Username' };

    expectTypeOf(metadata).toBeObject();
  });

  it('merges a type\'s per-type properties onto the shared common properties on its Leaf member', () => {
    const metadata: Metadata = {
      name: 'password',
      type: 'password',
      label: 'Password',
      showStrengthBar: true,
    };

    expectTypeOf(metadata).toBeObject();
  });

  it('leaves Group, Choice and Wizard members unaffected by a leaf type\'s per-type properties', () => {
    // @ts-expect-error showStrengthBar is a per-type leaf property, not available on a group
    const group: Metadata = { name: 'account', children: [], showStrengthBar: true };
    // @ts-expect-error showStrengthBar is a per-type leaf property, not available on a choice
    const choice: Metadata = { name: 'account', choice: [], showStrengthBar: true };
    // @ts-expect-error showStrengthBar is a per-type leaf property, not available on a wizard
    const wizard: Metadata = { name: 'account', wizard: true, children: [], showStrengthBar: true };

    expectTypeOf(group).toBeObject();
    expectTypeOf(choice).toBeObject();
    expectTypeOf(wizard).toBeObject();
  });

  it('keeps GetMetadataType output unchanged for a config that never calls withFieldProps', () => {
    const unchainedConfig = defineMetadata<{ text: string, password: string }, { label?: string }>();
    expectTypeOf(unchainedConfig.typeProperties).toEqualTypeOf<object>();

    type UnchainedMetadata = GetMetadataType<typeof unchainedConfig>;

    const metadata: UnchainedMetadata = { name: 'password', type: 'password', label: 'Password' };
    // @ts-expect-error password has no declared per-type properties without withFieldProps
    const withShowStrengthBar: UnchainedMetadata = { name: 'password', type: 'password', showStrengthBar: true };

    expectTypeOf(metadata).toBeObject();
    expectTypeOf(withShowStrengthBar).toBeObject();
  });

  it('keeps a per-type property readable and writable from computedProps thisField, with no special-casing', () => {
    // Read and write are checked as separate statements on purpose: `thisField`'s
    // parameters are deliberately compared loosely (method-signature typing, see
    // `ValueTypedComputedProps`), and reading a property's type right after writing
    // it in the same callback hits an unrelated, pre-existing TypeScript narrowing
    // quirk that also affects plain extended properties like `label`, not just a
    // per-type one, matching the "checks writes to the fieldValue" test above.
    const readMetadata: Metadata = {
      name: 'password',
      type: 'password',
      showStrengthBar: false,
      computedProps: [(thisField) => {
        expectTypeOf(thisField.showStrengthBar).toEqualTypeOf<boolean | undefined>();
      }],
    };

    const writeMetadata: Metadata = {
      name: 'password',
      type: 'password',
      computedProps: [(thisField) => {
        thisField.showStrengthBar = true;
        thisField.showStrengthBar = undefined;
      }],
    };

    expectTypeOf(readMetadata).toBeObject();
    expectTypeOf(writeMetadata).toBeObject();
  });

  it('rejects a declared per-type property on a type-less leaf', () => {
    // @ts-expect-error showStrengthBar belongs to password, not a type-less leaf
    const metadata: Metadata = { name: 'username', showStrengthBar: true };

    expectTypeOf(metadata).toBeObject();
  });

  it('offers the \'default\' entry\'s own per-type properties on a type-less leaf', () => {
    const defaultConfig = defineMetadata<
      { text: string, password: string }
    >().withFieldProps<{ default: { placeholderOverride?: string } }>();

    type DefaultMetadata = GetMetadataType<typeof defaultConfig>;

    expectTypeOf(defaultConfig.typeProperties).toEqualTypeOf<{ default: { placeholderOverride?: string } }>();

    const metadata: DefaultMetadata = { name: 'username', placeholderOverride: 'Enter value' };

    expectTypeOf(metadata).toBeObject();
  });
});
