# Crime Together

[Play Crime Together](https://nightbow.github.io/crime-together/) in a WebGL 2 browser. Explore Palm Bay on foot or by car, hit two banks and two jewelry stores, and lose the police.

![Crime Together title artwork](art/cover.webp)

## Play with friends

Choose a nickname, select **Create room**, then **Copy invite link**. Friends can open that link or use **Join room** with your six-character code. The host plays too. Each session supports one to four players.

Keep the host’s tab open and in the foreground. The host runs the simulation, and leaving ends the session. Cash is shared for the duration of the game. There’s no friendly fire. Walk up to a friend's stopped car to ride along.

Rooms use PeerJS Cloud for signaling and WebRTC for game data. No account is needed to play. Network restrictions and interruptions to the free connection service can prevent a connection. Share codes only with people you trust. Solo play runs locally.

## Controls

| Action | Desktop | Phone and iPad |
| --- | --- | --- |
| Move or steer | WASD or arrow keys | Left stick |
| Look | Mouse or right drag | Swipe on the city |
| Fire | Left click or Space | Hold gold button |
| Accelerate | W | Stick up or gold button |
| Sprint or brake | Shift | Runner or brake button |
| Enter, exit or rob | E | Tap the prompt or use button |
| Change weapon | 1, 2, 3 | Tap weapon |
| Reload | R | Tap ammo |
| Map | M | Tap radar |
| Menu | Esc or P | Pause button |

On foot, approach a gold bank or a pink diamond and start the robbery inside the ring. Stay in range for the countdown. A bank pays $5,000 and a jewelry store pays $2,400. Break line of sight and keep away from police to lose your stars. A bust costs up to $500.

## Build

The checked-in `index.html` and `art/` directory are ready to serve from the root of the main branch with GitHub Pages. To rebuild with a recent Node.js version, run `npm ci`, `npm test`, then `npm run build`. Use `node build.mjs --single standalone.html` to embed the art and fonts for offline solo play.

The game uses Three.js and PeerJS. See [third-party notices](NOTICES.txt) for library and typeface licenses. The title illustration was generated for Crime Together with OpenAI image generation.

