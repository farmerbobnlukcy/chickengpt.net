# ChickenGPT brain preview

This standalone Worker uses a Workers AI binding for Llama 3.1 8B and Llama Guard 3. The production ChickenGPT Worker ignores this directory. The preview has no custom domain routes. Lore lives in `src/personality.js`, and the model integration and session storage live in `src/worker.js`.

Up to 17 AI chat turns per UTC day are admitted across the preview, with up to 51 inference calls. Each turn reserves 330 estimated neurons from a 5,610-neuron daily budget, including checks before and after generation. Short input and output limits keep each call bounded. The budget reserves estimates, while Cloudflare meters actual usage. Sessions and IPs have separate minute and daily limits.

The browser keeps the transcript in memory. The Worker stores mood values and throttling counters, with IP counters keyed by a salted, daily hash. It does not store chat text in the database. Do not put personal information into the preview.

Deploy this Worker using `wrangler deploy --config brain-preview/wrangler.jsonc` from a verified GitHub commit. The first-deployment rollback is `wrangler delete chickengpt-brain-preview --config brain-preview/wrangler.jsonc`.
