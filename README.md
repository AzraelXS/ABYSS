# ABYSS

**Swallow the whole town.** A cheerful little hole game where you start out able to eat flowers and hydrants, and end up gulping down skyscrapers and the castle.

No ads. No loot boxes. No "watch a video to continue". No accounts, tracking or purchases. Just a game a kid can play until they're done, then put down.

![Gameplay: a size 7 hole swallowing an apartment block downtown](docs/gameplay.png)

## Playing

Open [`Abyss.html`](Abyss.html) in any modern browser. That's it: one file, no install, no build step, works offline (apart from the title font, which falls back gracefully).

- **Move:** drag anywhere (a floating thumbstick appears), arrow keys / WASD, or a gamepad
- **Pause:** `P` or `Esc`. The pause menu has **I'm done**, which ends the game early and shows what you ate
- **Play:** a relaxed game, eat at your own pace
- **2 minute rush:** eat as much of the town as you can before the clock runs out
- Pick your hole's colour from ten on the title screen

### How it plays

- Everything has a size. Once your hole is big enough, it fits, and falls in. Eat enough of what fits and you grow to the next size (there are nine).
- The town is a seeded, procedurally built voxel town: houses, shops, parks, a beach, a farm, a fair, downtown towers and a castle in the middle.
- Townsfolk and animals stroll about, and panic when you get close: a big red **!**, arms in the air, tiny screams. Cats are fastest, ducks quack, crabs scuttle, cows moo. Everyone is a little slower than a hole at full speed, and they can't run through buildings, so cornering them works.
- Chain gulps quickly for a rising musical scale.
- At the end you get a tally of everything you swallowed: people, cats, ducks, crabs, cows, skyscrapers, Ferris wheels, the castle, right down to the flowers.

## Playing together (family server)

The [`abyss-server/`](abyss-server) folder runs the same game for up to 16 players on your home network. One device shows a QR code, everyone else scans it with their phone and joins.

```bash
cd abyss-server
npm install
node server.js          # quick try, needs Node 18+
```

Or install it as a service that starts on boot:

```bash
cd abyss-server
npm install
sudo ./install.sh
```

In the lobby, **Start** plays with no timer: the round lasts until everyone has eaten their town or gone back to the menu. **3 minute rush** plays against the clock (change its length with `ROUND`). Holes can eat each other, and the town gets bigger with 4+ and 7+ players. See [`abyss-server/README.md`](abyss-server/README.md) for ports, firewall, round length and updating.

### How multiplayer works

Each phone plays out its own timeline, so a laggy Wi-Fi connection never makes your own hole stutter or rubber-band. The server only runs the lobby and the round clock, relays every player's path to everyone else 20 times a second, and keeps a copy of each timeline so a locked phone or reloaded page picks up right where it left off. The notes at the top of the `Sim` section in the HTML explain the details.

## Under the hood

- One self-contained HTML file: hand-written WebGL renderer, voxel models defined in code, sounds synthesised with the Web Audio API. No libraries, no assets to download.
- The server is ~75 lines of Node with two small dependencies (`ws`, `qrcode-generator`).
- `abyss-server/index.html` is a copy of `Abyss.html`. Keep the two in sync when changing the game.

## Project layout

```
Abyss.html              the whole game, single player, open it directly
abyss-server/
  server.js             lobby, round clock, timeline relay
  index.html            copy of Abyss.html served to players
  install.sh            installs a systemd service under /opt/abyss
  README.md             server setup notes
docs/gameplay.png       screenshot above
```
