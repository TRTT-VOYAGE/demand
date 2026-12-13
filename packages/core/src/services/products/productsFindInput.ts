const TRANSLATE_INPUT_FIELDS: ReadonlyArray<string> = Object.freeze([
	'locale',
	'value',
]);

const IMAGE_INPUT_FIELDS: ReadonlyArray<string> = Object.freeze([
	'locale',
	'url',
	'width',
	'height',
	'orientation',
]);

/**
 * The product fields a products filter may name, each with the fields its
 * value may hold: those of the GraphQL `ProductsFindInput` (`title`,
 * `description` and `details` are a `TranslateInput`, `image` an
 * `ImageInput`).
 *
 * `product.getProducts` is also a socket.io listener, and the socket layer
 * hands the caller's JSON to the service as it is, so the service checks it
 * here: no query operator (`$where`, `$expr`, ...) and no field such as `_id`,
 * `isDeleted` or `tenantId` that the service sets itself.
 */
export const PRODUCTS_FIND_INPUT_FIELDS: Readonly<
	Record<string, ReadonlyArray<string>>
> = Object.freeze({
	title: TRANSLATE_INPUT_FIELDS,
	description: TRANSLATE_INPUT_FIELDS,
	details: TRANSLATE_INPUT_FIELDS,
	image: IMAGE_INPUT_FIELDS,
});

export const PRODUCTS_FIND_INPUT_KEYS: ReadonlyArray<string> = Object.freeze(
	Object.keys(PRODUCTS_FIND_INPUT_FIELDS),
);

type FieldValue = string | number | boolean | null;

// GraphQL may build its input objects without a prototype
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' &&
	value !== null &&
	!Array.isArray(value) &&
	[Object.prototype, null].includes(Object.getPrototypeOf(value));

const isFieldValue = (value: unknown): value is FieldValue =>
	value === null ||
	typeof value === 'string' ||
	typeof value === 'boolean' ||
	(typeof value === 'number' && Number.isFinite(value));

/**
 * The caller's part of a products filter: the fields of `ProductsFindInput`
 * only, each `null` or an object of the fields its input type declares, with
 * plain values, as GraphQL would have checked it. An explicit `null` stays a
 * condition (the field is null or missing); an omitted field is no condition.
 *
 * @param {unknown} findInput the filter the caller sent (GraphQL or socket.io)
 * @returns {Record<string, Record<string, FieldValue> | null>} the filter to spread
 * @throws {Error} on any other key, an operator (`$...`) or a nested object
 */
export function toProductsFindFilter(
	findInput: unknown,
): Record<string, Record<string, FieldValue> | null> {
	if (findInput === undefined || findInput === null) {
		return {};
	}

	if (!isPlainObject(findInput)) {
		throw new Error('Invalid products filter');
	}

	const filter: Record<string, Record<string, FieldValue> | null> = {};

	for (const [key, value] of Object.entries(findInput)) {
		if (!PRODUCTS_FIND_INPUT_KEYS.includes(key)) {
			throw new Error('Invalid products filter');
		}

		if (value === undefined) {
			continue;
		}

		if (value === null) {
			filter[key] = null;
			continue;
		}

		const fields = PRODUCTS_FIND_INPUT_FIELDS[key];

		if (
			!isPlainObject(value) ||
			Object.entries(value).some(
				([field, fieldValue]) =>
					!fields.includes(field) || !isFieldValue(fieldValue),
			)
		) {
			throw new Error('Invalid products filter');
		}

		filter[key] = { ...(value as Record<string, FieldValue>) };
	}

	return filter;
}

/**
 * The products a page leaves out: a list of ids, as GraphQL's `[String]`
 * (whose items may be null).
 *
 * @param {unknown} existedProductsIds the ids the caller sent
 * @returns {Array<string | null>} the ids
 * @throws {Error} when it is not a list of strings (an operator object, say)
 */
export function toExistedProductsIds(
	existedProductsIds: unknown,
): Array<string | null> {
	if (existedProductsIds === undefined || existedProductsIds === null) {
		return [];
	}

	if (
		!Array.isArray(existedProductsIds) ||
		!existedProductsIds.every((id) => id === null || typeof id === 'string')
	) {
		throw new Error('Invalid product ids');
	}

	return [...existedProductsIds];
}
