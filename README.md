# Crime Together

[Play Crime Together](https://nightbow.github.io/crime-together/) in a WebGL 2 browser. Explore Palm Bay on foot or by car, hit three banks and three jewelry stores, and lose the police across 700 meters of downtown streets, winding roads and the coast highway.

![Crime Together title artwork](art/cover.webp)

## Play with friends

Choose a nickname, select **Create room**, then **Copy invite link**. Friends can open that link or use **Join room** with your six-character code. The host plays too. Each session supports one to four players.

Keep the host’s tab open and in the foreground. The host runs the simulation, and leaving ends the session. Each connected player gets the full heist payout and spends it independently. Your wallet, weapons, cars and home are automatically stored in this browser. Clearing site data clears that save. Playing on another browser or device starts a separate career. There’s no friendly fire. Walk up to a friend's stopped car to ride along.

Rooms use PeerJS Cloud for signaling and WebRTC for game data. No account is needed to play. Network restrictions and interruptions to the free connection service can prevent a connection. Share codes only with people you trust. Solo play runs locally.

## Controls

| Action | Desktop | Phone and iPad |
| --- | --- | --- |
| Move or steer | WASD or arrow keys | Left stick |
| Look | Mouse or right drag | Swipe on the city |
| Fire | Left click or Space | Hold gold button |
| Accelerate | W | Stick up or gold button |
| Sprint or brake | Shift | Runner or brake button |
| Use, shop, smash glass or open a vault | E | Tap the prompt or use button |
| Equipment | Q or 1–5 | Tap weapon |
| Reload | R | Tap ammo |
| Map | M | Tap radar |
| Menu | Esc or P | Pause button |

## Your first getaway

You start at Palm Court with a pistol, $1,200 and a Comet. Walk to the garage door to call your car. Select a destination on the map to mark it on your radar.

- Walk through the open door of Luxe Jewelers and approach a lit display case. Smash the glass to collect $800. There are three cases per store.
- Visit the vault inside Palm Bank. Start the robbery and stay by the vault for five seconds to collect $5,000.
- Keep buildings between you and the police. Lose one star at a time while unseen. Getting spotted again raises your wanted level. Regular patrols respond at one to three stars. At four and five, expect SWAT and faster reinforcements. Getting busted costs up to $500 and sends you back home.
- Buy an SMG, shotgun, rifle or grenade packs at the Gun Works counter. Use the equipment menu or the number keys to switch. Refill grenades at the shop.
- Compare five models at Coast Motors. The Comet has tight steering, the Bulldog handles dirt, the Viper GT is quick on pavement, the Zenith RS has the highest top speed and the Rally X accelerates fastest. Pick up purchases at any garage you own.
- Go inside a home to visit the realty counter. Upgrade to Marina Loft or Sunset Villa for a new garage, a new spawn point and more maximum health. You can switch between owned homes.

## Build

The checked-in `index.html` and `art/` directory are ready to serve from the root of the main branch with GitHub Pages. To rebuild with a recent Node.js version, run `npm ci`, `npm test`, then `npm run build`. Use `node build.mjs --single standalone.html` to embed the art and fonts for offline solo play.

The game uses Three.js and PeerJS. See [third-party notices](NOTICES.txt) for library and typeface licenses. The title illustration was generated for Crime Together with OpenAI image generation.

