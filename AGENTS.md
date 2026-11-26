
- AI calls go through `@lovable.dev/ai-gateway` inside edge functions only (admin fraud review in `detect-suspicious`); the client never holds prompts or keys.
- Store supplier activation codes in a service-only mapping table and replace new stock credentials through a database trigger; this covers both manual stock and supplier purchases without exposing supplier codes in purchase results.
- Resolve activation aliases against sold stock ownership in the edge function and redact supplier codes from responses; short aliases are not authorization credentials.
- Trial classification runs locally using the provider's published creation-time rules; account data does not need an API key or leave the browser.
