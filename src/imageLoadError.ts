/**
 * The error for a Load failure. `errors` holds the failure of each Source, in
 * the order of the Source list. It is empty when the Source list is empty.
 */
export default class ImageLoadError extends AggregateError {
  public override name = 'ImageLoadError'
  declare public readonly errors: unknown[]

  public constructor(errors: unknown[]) {
    super(
      errors,
      errors.length === 0
        ? 'react-image: the Source list is empty'
        : 'react-image: no Source loaded',
    )
  }
}
