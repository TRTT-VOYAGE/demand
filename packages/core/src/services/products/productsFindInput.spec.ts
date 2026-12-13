import {
	PRODUCTS_FIND_INPUT_KEYS,
	toExistedProductsIds,
	toProductsFindFilter,
} from './productsFindInput';

/**
 * `product.getProducts` is also a socket.io listener, and the socket layer
 * hands the caller's JSON to the service as it is: the filter takes the
 * `ProductsFindInput` fields with plain values only.
 */
describe('toProductsFindFilter', () => {
	it('keeps what the apps send: nothing, or the ProductsFindInput fields', () => {
		expect(toProductsFindFilter(undefined)).toEqual({});
		expect(toProductsFindFilter(null)).toEqual({});
		expect(toProductsFindFilter({})).toEqual({});

		expect(
			toProductsFindFilter({
				title: { locale: 'en-US', value: 'Pizza' },
				image: { locale: 'en-US', url: 'https://x/y.png', width: 10 },
			}),
		).toEqual({
			title: { locale: 'en-US', value: 'Pizza' },
			image: { locale: 'en-US', url: 'https://x/y.png', width: 10 },
		});

		for (const key of PRODUCTS_FIND_INPUT_KEYS) {
			expect(toProductsFindFilter({ [key]: { locale: 'en' } })).toEqual({
				[key]: { locale: 'en' },
			});
		}
	});

	it('accepts an input object GraphQL built without a prototype', () => {
		const title = Object.assign(Object.create(null), {
			locale: 'en-US',
			value: 'Pizza',
		});
		const findInput = Object.assign(Object.create(null), { title });

		expect(toProductsFindFilter(findInput)).toEqual({
			title: { locale: 'en-US', value: 'Pizza' },
		});
	});

	it('refuses an operator as a top-level key', () => {
		for (const key of ['$where', '$expr', '$or', '$and', '$nor', '$text']) {
			expect(() =>
				toProductsFindFilter({ [key]: 'this.price > 0' }),
			).toThrow('Invalid products filter');
		}
	});

	it('refuses a key that would compete with the conditions the service sets', () => {
		for (const key of [
			'_id',
			'isDeleted',
			'tenantId',
			'price',
			'title.value',
		]) {
			expect(() => toProductsFindFilter({ [key]: 'x' })).toThrow(
				'Invalid products filter',
			);
		}
	});

	it('refuses an operator, a dotted path or a nested object inside a field', () => {
		const values: unknown[] = [
			{ $regex: '.*' },
			{ value: { $ne: '' } },
			{ locale: 'en', $where: 'sleep(1000)' },
			{ 'value.x': 'y' },
			'Pizza',
			['Pizza'],
			{ value: () => 1 },
			{ width: Infinity },
		];
		for (const value of values) {
			expect(() => toProductsFindFilter({ title: value })).toThrow(
				'Invalid products filter',
			);
		}
	});

	it('refuses a filter that is not an object', () => {
		for (const findInput of ['$where', 1, true, [{ title: {} }]]) {
			expect(() => toProductsFindFilter(findInput)).toThrow(
				'Invalid products filter',
			);
		}
	});
});

describe('toExistedProductsIds', () => {
	it('keeps a list of ids, and an absent one is empty', () => {
		expect(toExistedProductsIds(undefined)).toEqual([]);
		expect(toExistedProductsIds(null)).toEqual([]);
		expect(toExistedProductsIds(['a', 'b'])).toEqual(['a', 'b']);
	});

	it('refuses anything else, such as an operator object', () => {
		for (const ids of [{ $exists: true }, 'a', [{ $ne: null }], [1]]) {
			expect(() => toExistedProductsIds(ids)).toThrow(
				'Invalid product ids',
			);
		}
	});
});
