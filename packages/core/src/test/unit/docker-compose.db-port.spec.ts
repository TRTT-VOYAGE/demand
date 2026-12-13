import { publishedPorts, readDefaultCompose } from './composePublishedPorts';

const compose = readDefaultCompose();

/**
 * The default `docker compose up` runs MongoDB without authentication, so it
 * publishes the database port on this machine only; the api reaches the
 * database over the compose network.
 */
describe('docker-compose.yml', () => {
	it('publishes the unauthenticated MongoDB on the loopback address only', () => {
		const dbPorts = publishedPorts(compose).db;

		expect(dbPorts).toEqual(['127.0.0.1:27017:27017']);
	});

	it('reads the published ports of every service', () => {
		// a guard for the reader: the services that publish ports today
		expect(Object.keys(publishedPorts(compose))).toEqual(
			expect.arrayContaining(['db', 'api', 'admin-web']),
		);
	});
});
