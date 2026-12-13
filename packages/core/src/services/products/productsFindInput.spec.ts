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

		expect(
			toProductsFindFilter({
				image: {
					locale: 'en',
					url: 'u',
					width: 1,
					height: 2,
					orientation: 0,
				},
			}),
		).toEqual({
			image: {
				locale: 'en',
				url: 'u',
				width: 1,
				height: 2,
				orientation: 0,
			},
		});
	});

	it('keeps an explicit null as a condition, and drops an omitted field', () => {
		expect(toProductsFindFilter({ title: null })).toEqual({ title: null });
		expect(
			toProductsFindFilter({ title: undefined, details: null }),
		).toEqual({ details: null });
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

	it('refuses any other top-level key, such as those the service sets itself', () => {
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

	it('refuses an operator, an undeclared field or a nested object inside a field', () => {
		const filters: unknown[] = [
			{ title: { $regex: '.*' } },
			{ title: { value: { $ne: '' } } },
			{ title: { locale: 'en', $where: 'sleep(1000)' } },
			{ title: { 'value.x': 'y' } },
			{ title: { locale: 'en', value: 'Pizza', _id: 'x' } },
			{ title: { url: 'u' } },
			{ image: { value: 'Pizza' } },
			{ title: 'Pizza' },
			{ title: ['Pizza'] },
			{ title: { value: () => 1 } },
			{ image: { width: Infinity } },
		];
		for (const filter of filters) {
			expect(() => toProductsFindFilter(filter)).toThrow(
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

	it('keeps null items, which GraphQL [String] allows', () => {
		expect(toExistedProductsIds([null, 'p1'])).toEqual([null, 'p1']);
	});

	it('refuses anything else, such as an operator object', () => {
		for (const ids of [{ $exists: true }, 'a', [{ $ne: null }], [1]]) {
			expect(() => toExistedProductsIds(ids)).toThrow(
				'Invalid product ids',
			);
		}
	});
});
