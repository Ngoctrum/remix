
- AI calls go through `@lovable.dev/ai-gateway` inside edge functions only (admin fraud review in `detect-suspicious`); the client never holds prompts or keys.
- Store supplier activation codes in a service-only mapping table and replace new stock credentials through a database trigger; this covers both manual stock and supplier purchases without exposing supplier codes in purchase results.
- Resolve activation aliases against sold stock ownership in the edge function and redact supplier codes from responses; short aliases are not authorization credentials.
- Trial classification runs locally using the provider's published creation-time rules; account data does not need an API key or leave the browser.
- New user activation assistance streams through the AI SDK Responses adapter in an authenticated edge function; existing admin AI clients and models stay unchanged.
- Activation tracking is separate from purchase settlement and is writable only by server functions; user history and order views share owner-scoped reads and foreground status refreshes.
- Normalize provider request_status and explicit device success flags in shared tracking; reject repeat provider purchases after a device is ready so activation, lookup, history, and orders agree.
- Keep AI activation support denials in a service-only access-state table; reloads and repeated submissions must not replay a blocked provider call.
- Validate ShopCloudPhone responses through the shared parser and diagnose connectivity with an admin-only catalog read; this avoids purchases during checks and keeps provider error contents private.
