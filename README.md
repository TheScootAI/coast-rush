# Coast Rush

[Play Coast Rush on GitHub Pages](https://thescootai.github.io/coast-rush/)

Bobby, Ethan, Scott and Stephen race one-wheel boards along the San Francisco waterfront. Choose a rider, jump over barricades and hit the yellow pads for a speed boost.

## Playing with friends

Choose **Race Friends**, then **Create Room**. Select a course and use **Copy Invite** to send the room link to the other riders. They can also enter the six-character code. Each guest chooses an available rider and presses **Ready**. The host starts the race when everyone is ready. Rooms support two to four players.

Use the up and down arrow keys to change lanes and Space to jump. On a phone, swipe vertically or tap the lane buttons and use Jump. Solo races can be paused. Online races keep running when the menu is open.

| Rider | Advantage |
| --- | --- |
| Bobby | Faster recovery after a collision |
| Ethan | Longer jumps |
| Scott | Longer boosts |
| Stephen | Quicker lane changes |

## Tricks and Rush

Every jump gives the same turbo boost as a yellow pad, including launches from teal ramps. Each new takeoff refreshes the timer. Scott gets 1.9 seconds of turbo and everyone else gets 1.4 seconds.

- Tap Jump or press Space again in the air to backflip. Land one after taking a ramp or clearing a hazard to earn charge. Time the second tap near the peak for extra charge.
- Chain rings, pads and jumps within 3.6 seconds to build a combo. A collision breaks the chain.
- When the meter fills, tap Rush or press Shift for 2.65 seconds of extra speed and protection. You can smash through walls during Rush.
- Watch for rolling barrels on Sunset Sprint. On Midnight Mile, change lanes around the tall red walls or use Rush. A normal jump cannot clear them.

Fastest time wins. Style points and your best combo are separate from the race order.

## Development

Use Node.js 24 or later. There are no package dependencies.

```sh
npm run dev
```

Open http://localhost:4173/ in separate tabs to test multiplayer. The development server stores rooms in an in-memory SQLite database that resets on restart.

```sh
npm run build
npm run validate
node scripts/engine.test.mjs
node scripts/rooms.test.mjs
```

## Hosting

GitHub Pages publishes the `docs` directory on `main`. The static client runs solo races locally. Online sessions use the existing [Coast Rush server](https://coast-rush-bay-crew-4.giddyflair64.chatgpt.site/) and work across both sites. If the browser blocks cross-origin play, the game offers a link to open multiplayer on the server.

The server source lives in `worker/index.js`, with the shared race simulation in `docs/engine.js` and a D1 migration in `drizzle`. The build embeds the client and simulation in `dist/server/index.js`. Server changes require a separate Worker deployment with the D1 binding `DB`. GitHub Pages deploys only the client.

Barlow Condensed and Oswald are bundled with their respective font licenses in `docs`.
