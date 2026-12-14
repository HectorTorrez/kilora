const CACHE_NAME = "kilora-offline-v1";
const OFFLINE_URL = "/offline.html";
const OFFLINE_ASSETS = [OFFLINE_URL, "/icon.svg"];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(OFFLINE_ASSETS))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE_NAME)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.registration.navigationPreload?.enable())
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const { request } = event;
	if (request.method !== "GET" || request.mode !== "navigate") return;
	event.respondWith(
		Promise.resolve(event.preloadResponse)
			.then((preloaded) => preloaded ?? fetch(request))
			.catch(async () => {
				const offline = await caches.match(OFFLINE_URL);
				return offline ?? Response.error();
			}),
	);
});
