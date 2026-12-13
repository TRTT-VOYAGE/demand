import { publishedPorts, readDefaultCompose } from './composePublishedPorts';

/** A published port as Compose reads it when the variables it names are unset. */
const withDefaults = (port: string) =>
	port.replace(/\$\{[A-Z_]+:-([^}]*)\}/g, '$1');

const compose = readDefaultCompose();

/**
 * The default `docker compose up` runs the API with NODE_ENV=development, with
 * the development secrets of the repository and the first admin's default
 * password, so it publishes the API on this machine only unless
 * API_PUBLISH_HOST says otherwise.
 */
describe('docker-compose.yml', () => {
	it('publishes the API on the loopback address unless API_PUBLISH_HOST says otherwise', () => {
		const apiPorts = publishedPorts(compose).api;

		expect(apiPorts.map(withDefaults)).toEqual([
			'127.0.0.1:5500:5500',
			'127.0.0.1:2087:2087',
			'127.0.0.1:2086:2086',
			'127.0.0.1:8443:8443',
		]);
		for (const port of apiPorts) {
			expect(port.startsWith('${API_PUBLISH_HOST:-127.0.0.1}:')).toBe(
				true,
			);
		}
	});

	it('reads the published ports of every service', () => {
		// a guard for the reader: the services that publish ports today
		expect(Object.keys(publishedPorts(compose))).toEqual(
			expect.arrayContaining(['db', 'api', 'admin-web']),
		);
	});
});
