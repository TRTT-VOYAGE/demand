/**
 * The product fields a products filter may name: those of the GraphQL
 * `ProductsFindInput` (`title`, `description` and `details` are translations,
 * `image` an image).
 *
 * `product.getProducts` is also a socket.io listener, and the socket layer
 * hands the caller's JSON to the service as it is, so the service checks it
 * here: no query operator (`$where`, `$expr`, ...) and no field such as `_id`,
 * `isDeleted` or `tenantId` that the service sets itself.
 */
export const PRODUCTS_FIND_INPUT_KEYS: ReadonlyArray<string> = Object.freeze([
	'title',
	'description',
	'details',
	'image',
]);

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
 * only, each an object of plain values, as GraphQL would have checked it.
 *
 * @param {unknown} findInput the filter the caller sent (GraphQL or socket.io)
 * @returns {Record<string, Record<string, FieldValue>>} the filter to spread
 * @throws {Error} on any other key, an operator (`$...`) or a nested object
 */
export function toProductsFindFilter(
	findInput: unknown,
): Record<string, Record<string, FieldValue>> {
	if (findInput === undefined || findInput === null) {
		return {};
	}

	if (!isPlainObject(findInput)) {
		throw new Error('Invalid products filter');
	}

	const filter: Record<string, Record<string, FieldValue>> = {};

	for (const [key, value] of Object.entries(findInput)) {
		if (!PRODUCTS_FIND_INPUT_KEYS.includes(key)) {
			throw new Error('Invalid products filter');
		}

		if (value === undefined || value === null) {
			continue;
		}

		if (
			!isPlainObject(value) ||
			Object.entries(value).some(
				([field, fieldValue]) =>
					field.startsWith('$') ||
					field.includes('.') ||
					!isFieldValue(fieldValue),
			)
		) {
			throw new Error('Invalid products filter');
		}

		filter[key] = { ...(value as Record<string, FieldValue>) };
	}

	return filter;
}

/**
 * The products a page leaves out: a list of ids, as GraphQL's `[String]`.
 *
 * @param {unknown} existedProductsIds the ids the caller sent
 * @returns {string[]} the ids
 * @throws {Error} when it is not a list of strings (an operator object, say)
 */
export function toExistedProductsIds(existedProductsIds: unknown): string[] {
	if (existedProductsIds === undefined || existedProductsIds === null) {
		return [];
	}

	if (
		!Array.isArray(existedProductsIds) ||
		!existedProductsIds.every((id) => typeof id === 'string')
	) {
		throw new Error('Invalid product ids');
	}

	return [...existedProductsIds];
}
