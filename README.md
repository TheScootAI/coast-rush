# Coast Rush

[Play Coast Rush on GitHub Pages](https://thescootai.github.io/coast-rush/)

Bobby, Ethan, Scott and Stephen race one-wheel boards along the San Francisco waterfront. Choose a rider, jump over barricades and hit the yellow pads for a speed boost.

## Solo races and the Coast Cup

Select **Solo Race** and choose any course, or enter **Coast Cup** to run all four. Each round pays 10, 6, 3 or 1 point in finish order. Ties go to the lowest total race time. A retry replaces the round. The cup lasts until you leave the series or reload. Your best times are saved on this device.

On the rider screen, **Test sound** unmutes the game and plays a short chime and music sample. Use **Mute** on the rider screen or in the race menu to silence both.

## Daily Chase

Choose **Solo Race** and **Daily Chase**. Everyone gets the same layout until midnight Pacific. Finish the course, beat the pacer and complete the featured stunt. You can earn the three goals on separate attempts.

Race the blue pacer first. After a finish, **Race my ghost** replays your fastest ride using the original rider and controls. Try spending Rush earlier or taking a different rail. Watch your lead at each quarter and check the finish screen for seconds gained or lost in each section. The regular jump rules still apply.

Daily progress stays in this browser and is separate on each site. A slower run can earn a goal without replacing your ghost. Daily runs leave your standard course records alone.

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

Clear a cone, rail, rolling barrel or Kraken tentacle in your lane to get the same turbo as a yellow pad. The boost starts as you cross the hazard. Empty jumps, flips and ramp takeoffs alone give no turbo. Scott gets 1.9 seconds of turbo and everyone else gets 1.4 seconds.

- Tap Jump or press Space again in the air to backflip. Land one after taking a ramp or clearing a hazard to earn charge. Time the second tap near the peak for extra charge.
- Chain rings, pads and clean jumps within 3.6 seconds to build a combo. A collision breaks the chain.
- When the meter fills, tap Rush or press Shift for 2.65 seconds of extra speed and protection. You can smash through walls during Rush.
- Watch for rolling barrels on Sunset Sprint. On Midnight Mile, change lanes around the tall red walls or use Rush. A normal jump cannot clear them.

Fastest time wins. Style points and your best combo are separate from the race order.

## Fuse Rails

On Golden Gate, Sunset Sprint and Midnight Mile, ride onto a pink rail or follow the safer ring trail two lanes away. The first rail starts 164 m into the race in the third lane from the top. Later rail locations vary. You can steer off before the red gate.

Stay on the rail until the Jump button turns green, then tap it or press Space. Clearing the gate sets off fireworks, fills Rush and adds 1,500 style on top of the regular obstacle turbo. Spending a full Rush before the gate can give you room for the refill. A shield save or a ground smash protects you without earning the stunt. Jumping the gate without grinding earns the usual obstacle reward only.

## Gear and Kraken Bay

- Steer into a blue shield to absorb one collision. Pick up a pink magnet to pull rings from adjacent lanes for eight seconds.
- Kraken Bay has eight attacks. Pink lanes show where tentacles will strike. Take the clear lane to avoid a fight, or jump or Rush through a tentacle to score a hit. A shield alone will protect you without damaging the Kraken.
- Five hits sink your Kraken, turn the remaining tentacles into rings, fill Rush and award 5,000 style points. Each rider fights their own Kraken. The first rider over the line still wins the race.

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
node scripts/audio.test.mjs
node scripts/stunt.test.mjs
node scripts/ghost.test.mjs
```

## Hosting

GitHub Pages publishes the `docs` directory on `main`. The static client runs solo races locally. Online sessions use the existing [Coast Rush server](https://coast-rush-bay-crew-4.giddyflair64.chatgpt.site/) and work across both sites. If the browser blocks cross-origin play, the game offers a link to open multiplayer on the server.

The server source lives in `worker/index.js`, with the shared race simulation in `docs/engine.js` and a D1 migration in `drizzle`. The build embeds the client and simulation in `dist/server/index.js`. Server changes require a separate Worker deployment with the D1 binding `DB`. GitHub Pages deploys only the client.

Barlow Condensed and Oswald are bundled with their respective font licenses in `docs`.
