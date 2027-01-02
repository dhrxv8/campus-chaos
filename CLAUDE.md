# Working on Campus Chaos

Start from the latest integrated branch, currently `codex/next`. Read [the handover](HANDOVER.md) and [the QA report](QA_REPORT.md) for the last tested revisions. Use Node 22 or newer and `npm ci`. Run `npm run dev` and open [the local game](http://localhost:3210/?muted). The server also accepts a different `PORT`.

## Creative direction

Build a believable Tempe campus with fictional adult students. Let the jokes come from dialogue, situations and wardrobe. Preserve the measured plan and change individual faces, furniture or routes only where there is evidence. Leave the affiliation disclaimer visible. Avoid official marks, mascots, real names and likenesses. Use invented Greek organizations, keep cup pong alcohol-free and keep vaping references satirical.

The playable bodies are the six skinned rigs in `client/three/people`. Check both distances and inspect hands, shoes and face movement during transitions. Use the same bones for gameplay, emotes, vehicles, props and film. Keep people arriving gradually. A few passing students should remain visible.

## Engineering checks

- Share gameplay changes between solo and online through `client/core`. Validate any new client message in `server/validate.js`. Check rooms, parties, voice privacy and mission progression after changes to movement or joining.
- Run `npm test`, `npm run smoke`, `node tests/staging-probe.js`, `npm run browser` and `node tests/sound-browser.js` in sequence. Install the matching browser with `./node_modules/.bin/playwright-core install chromium`. Test browser launches must include `--mute-audio`. Keep one heavy job running at a time on memory-limited Macs.
- Check a fixed camera with `BUDGET=1 node tests/budget.test.js`. Use `?stats&muted` and [the measurement notes](QA_REPORT.md) for actual gameplay performance.
- Record outside asset provenance and permissions in [the asset register](ASSET_LICENSES.md). Photos are references only. Keep personal information, local paths, secrets, generated builds and test captures out of commits unless a specific sanitized capture is selected for documentation.
- Push reviewed changes on a separate branch without force. Public deployment requires explicit approval.
