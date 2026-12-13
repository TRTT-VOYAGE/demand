import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The repository's default `docker-compose.yml`, as text. */
export function readDefaultCompose(): string {
	return readFileSync(
		join(__dirname, '..', '..', '..', '..', '..', 'docker-compose.yml'),
		'utf8',
	);
}

/**
 * The ports each service of a compose file publishes, as written
 * (`service -> ['host:container', ...]`), read line by line: the file keeps
 * the two-level layout `services:` / `<service>:` / `ports:` / `- '...'`.
 *
 * @param {string} compose the compose file's text
 * @returns {Record<string, string[]>} the published ports of each service
 */
export function publishedPorts(compose: string): Record<string, string[]> {
	const ports: Record<string, string[]> = {};
	let service: string | null = null;
	let inPorts = false;

	for (const raw of compose.split(/\r?\n/)) {
		const line = raw.replace(/\s+#.*$/, '');
		if (/^\S/.test(line)) {
			service = null;
			inPorts = false;
			continue;
		}
		const serviceMatch = /^ {4}([\w.-]+):\s*$/.exec(line);
		if (serviceMatch) {
			service = serviceMatch[1];
			inPorts = false;
			continue;
		}
		if (/^ {8}\S/.test(line)) {
			inPorts = /^ {8}ports:\s*$/.test(line);
			continue;
		}
		const item = /^ {12}-\s*['"]?([^'"]+?)['"]?\s*$/.exec(line);
		if (inPorts && service && item) {
			(ports[service] ??= []).push(item[1]);
		}
	}

	return ports;
}
