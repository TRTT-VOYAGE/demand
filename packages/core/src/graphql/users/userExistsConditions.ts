/**
 * The customer fields the public `isUserExists` query may look up.
 *
 * The client names the field (`memberKey`) and that name becomes a key of the
 * Mongo filter, so only these plain profile fields are accepted: no operator,
 * no dotted path and no other field.
 */
export const USER_EXISTS_MEMBER_KEYS: ReadonlyArray<string> = Object.freeze([
	'apartment',
	'email',
	'firstName',
	'image',
	'lastName',
	'phone',
]);

/**
 * Builds the part of the `isUserExists` filter that the client controls.
 *
 * @param memberKey the customer field to compare
 * @param memberValue the value that field must equal
 * @returns a filter with exactly one plain field
 * @throws {Error} when the field is not on the list above or the value is not a string
 */
export function toUserExistsMemberFilter(
	memberKey: unknown,
	memberValue: unknown,
): { [key: string]: string } {
	if (
		typeof memberKey !== 'string' ||
		!USER_EXISTS_MEMBER_KEYS.includes(memberKey)
	) {
		throw new Error('Unsupported member key');
	}

	// GraphQL declares the value a String; the filter takes a plain string only.
	if (typeof memberValue !== 'string') {
		throw new Error('Unsupported member value');
	}

	return { [memberKey]: memberValue };
}
