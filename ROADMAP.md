# Roadmap

Priorities from where the project stands ([HANDOVER.md](HANDOVER.md)). An item is done when its criteria are met and recorded in [QA_REPORT.md](QA_REPORT.md).

## Must, before anyone outside plays

| Item | Done when |
| --- | --- |
| Finish the new characters | Every player and student uses them; no MakeHuman files are left unused; `npm test` and `npm run test:browser` pass; licences are listed. |
| Clear the assets | No entry in [ASSET_LICENSES.md](ASSET_LICENSES.md) says origin or licence unknown; the published trailer uses only cleared music. |
| Choose a code licence | The owner has decided, and the repository says so. |
| Real devices | The 15 minute checklist passes on one iPhone (Safari), one Android phone, and desktop Chrome, Safari and Firefox. |
| Frame rate | Measured while walking on a laptop with integrated graphics and on both phones, per preset; Automatic settles at 30 fps or better on each. |
| Voice across networks | Two devices on different networks talk through the relay, including one restrictive network; mute and block work. |
| Private preview | With the owner's OK: deployed as in [DEPLOYMENT.md](DEPLOYMENT.md), release checks done, a backup restored once, and a named person reads reports. |

## Should

| Item | Done when |
| --- | --- |
| First-time players | Five people who have not seen the game get from the title to finishing chapter 1 without help, on phone and desktop; what stopped them is fixed. |
| Small faults | The list under "Known faults" in the handover is empty. |
| Boards | Daily and weekly boards show real scores in the phone and on the web page, or the placeholder is removed. |
| Faster checks | `npm run test:browser` finishes in under 30 minutes on a 4 core machine without dropping a check, and runs in CI on demand. |
| Loading on mobile | The campus is playable within 20 s on a mid-range phone on 4G, measured from a cold cache. |

## Later

| Item | Done when |
| --- | --- |
| Map accuracy | Sites marked approximate in [docs/TEMPE-52.md](docs/TEMPE-52.md) are checked against current photos; routes and accessible entrances are verified in person. |
| More than one server | Room workers and a room directory, saves in shared storage; two hosts pass the staging probe and a player can rejoin after either restarts. |
| Accounts | A returning player keeps progress on a second device without weakening guest privacy. |
| Optional live imagery | Licensed for the region, attributed on screen, and the game still plays with the key unset. |

Keep solo play working throughout.
