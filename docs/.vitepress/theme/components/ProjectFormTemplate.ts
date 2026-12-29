import type { GetDynamicFormSettingsType, GetMetadataType } from '@bach.software/vue-dynamic-form';
import { extendMetadata } from '@bach.software/vue-dynamic-form-starter';

// #region metadata-configuration
/**
 * The starter catalogue plus the field types this project needs:
 * a slider `range` and a star `rating`. Each type's own properties
 * (fifth generic) are only offered on a field of that type, not shared
 * across every field like the starter's common properties are.
 */
export const projectMetadata = extendMetadata<
  {
    range: string
    rating: number
  },
  object,
  object,
  object,
  {
    range: {
      /** Lowest selectable value of the range control. */
      min?: number
      /** Highest selectable value of the range control. */
      max?: number
      /** Step size of the range control. */
      step?: number
    }
    rating: {
      /** Highest selectable rating. */
      maxRating?: number
    }
  }
>();

export type Metadata = GetMetadataType<typeof projectMetadata>;
export type Settings = GetDynamicFormSettingsType<typeof projectMetadata>;
// #endregion metadata-configuration
