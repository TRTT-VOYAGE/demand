import {
	USER_EXISTS_MEMBER_KEYS,
	toUserExistsMemberFilter,
} from './userExistsConditions';

/**
 * `isUserExists` is public and the client names the field it compares. The
 * name becomes a key of the Mongo filter, so only a listed field and a plain
 * string value are accepted.
 */
describe('toUserExistsMemberFilter', () => {
	it('keeps the lookups the apps make', () => {
		// the admin customer form checks that an email is not taken
		expect(
			toUserExistsMemberFilter('email', 'customer@example.com'),
		).toEqual({ email: 'customer@example.com' });

		for (const key of USER_EXISTS_MEMBER_KEYS) {
			expect(toUserExistsMemberFilter(key, 'value')).toEqual({
				[key]: 'value',
			});
		}
	});

	it.each([
		[
			'operator names',
			[
				'$where',
				'$expr',
				'$function',
				'$or',
				'$and',
				'$nor',
				'$jsonSchema',
				'$text',
				'$comment',
			],
		],
		[
			'fields that are not on the list, and dotted paths',
			[
				'hash',
				'_id',
				'isDeleted',
				'isBanned',
				'stripeCustomerId',
				'socialIds',
				'devicesIds',
				'geoLocation.city',
				'email.0',
				' email',
				'Email',
				'',
			],
		],
		[
			'names that only exist on the object prototype',
			['__proto__', 'constructor', 'toString', 'hasOwnProperty'],
		],
		[
			'field names that are not strings',
			[undefined, null, 1, {}, ['email']],
		],
	])('refuses %s as the field', (_kind: string, keys: unknown[]) => {
		for (const key of keys) {
			expect(() => toUserExistsMemberFilter(key, 'value')).toThrow(
				'Unsupported member key',
			);
		}
	});

	it('refuses a value that is not a string', () => {
		for (const value of [
			{ $ne: null },
			{ $regex: '.*' },
			['a'],
			1,
			true,
			null,
			undefined,
		]) {
			expect(() => toUserExistsMemberFilter('email', value)).toThrow(
				'Unsupported member value',
			);
		}
	});

	it('returns exactly one field, so it cannot replace the fixed conditions', () => {
		const filter = toUserExistsMemberFilter('phone', '+100000000');

		expect(Object.keys(filter)).toEqual(['phone']);
		expect(
			Object.keys({
				_id: { $nin: [] },
				isDeleted: { $eq: false },
				...filter,
			}),
		).toEqual(['_id', 'isDeleted', 'phone']);
	});

	it('cannot be extended at run time', () => {
		expect(Object.isFrozen(USER_EXISTS_MEMBER_KEYS)).toBe(true);
	});
});
