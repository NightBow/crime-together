# Crime Together

[Play Crime Together](https://nightbow.github.io/crime-together/) in a WebGL 2 browser. Explore Palm Bay on foot or by car, hit three banks and three jewelry stores, and lose the police across 700 meters of downtown streets, winding roads and the coast highway.

![Crime Together title artwork](art/cover.webp)

## Play with friends

Choose a nickname, select **Create room**, then **Copy invite link**. Friends can open that link or use **Join room** with your six-character code. The host plays too. Each session supports one to four players.

Keep the host’s tab open and in the foreground. The host runs the simulation, and leaving ends the session. Each connected player gets the full bank or jewelry payout once the robber and recipient have escaped. Wallets, weapons, ammo, clothes, owned cars, property and police descriptions are saved in this browser. Trunks are personal storage for the current session. Your equipment stays yours when the session ends. Clearing site data clears that save. Playing on another browser or device starts a separate career. There’s no friendly fire. Walk up to a friend's stopped car to ride along.

Rooms use PeerJS Cloud for signaling and WebRTC for game data. No account is needed to play. Network restrictions and interruptions to the free connection service can prevent a connection. Share codes only with people you trust. Solo play runs locally.

## Controls

| Action | Desktop | Phone and iPad |
| --- | --- | --- |
| Move or steer | WASD or arrow keys | Left stick |
| Look | Mouse or right drag | Swipe on the city |
| Fire | Left click or Space | Hold the gold trigger and drag to aim |
| Accelerate | W | Push the stick forward |
| Toggle sprint | Tap Shift | Tap runner |
| Brake | Hold Shift | Hold brake |
| Use, shop, smash glass or open a vault | E | Tap the prompt or use button |
| Equipment | Hold Q and move mouse, or 1–8 | Drag from bag and release, or tap bag and tap a slot |
| Reload | R | Tap ammo |
| Map | M | Tap radar |
| Menu | Esc or P | Pause button |

## Your first getaway

You start inside Palm Court with a pistol, 12 loaded rounds, 240 spare rounds, two smoke grenades, $1,200 and a Comet. A second outfit and mask are free in your wardrobe. Select a destination on the map to mark it on your radar.

- Walk through the open door of Luxe Jewelers and approach a lit case. Smash the glass to take $800. There are three cases per store. The sales desk sells a diamond chain.
- Visit the vault inside Palm Bank. Stay there for five seconds to take $5,000. Starting a vault job or breaking a display triggers the security alarm.
- Use a green ATM outside a bank or car dealer for $450. Bring stolen vehicles to the green bay at Bay Customs and stop to sell. These payouts are personal.
- At-risk money stays out of your wallet until the police call and chase are over. A bust forfeits that loot, costs up to $500 and sends you back home. Leaving the room also forfeits unsecured loot.

## Police and disguise rules

Civilians, employees and drivers can report crimes they witness. A civilian call takes 2.9 seconds and an officer can radio in a report in 0.65 seconds. There are regular patrols on the streets. Reinforcements wait 5.5 seconds after the first alert and arrive by car from at least 96 meters away, outside the crew’s view. At four and five stars expect SWAT. A fallen officer leaves a driveable vehicle if they had one.

Gold stars mean an active chase. Use buildings or a smoke grenade to break line of sight and lose stars one at a time. Being spotted again during the search raises the level. A smoke cloud blocks sight for nine seconds.

Red stars mean you escaped and can keep your payout. Officers remember only details seen during a pursuit. One match on your outfit, exposed face, specific mask or exact vehicle restores the remembered level. Check **On file** to see what still needs changing. Change those details out of sight. Leaving a known vehicle stops a car match on foot, but get into a different car to clear its entry. Once all recorded details differ, the entire record clears. Returning to the old look or car afterward is safe.

## Gear, vehicles and shops

- The wheel holds your pistol, one long gun, explosive grenades, smoke grenades, bare hands and a mask toggle. Select fists and press fire to punch. Both driver and passengers can fire guns. On a keyboard, 1–4 select the pistol, SMG, shotgun and rifle, 5–6 select grenades and smoke, 7 selects fists and 8 toggles the mask.
- Buy weapons and ammunition at Gun Works. Reloading consumes reserve rounds. Buy new outerwear or face covers at Thread Club. Carry one outfit and one mask. A shop with a fallen employee cannot sell until they return in 35 seconds.
- Open the home menu to change outfits, exchange equipment or recall items. Call a car at your garage door, walk behind the car and open the trunk. Use **Pack from home** for extra clothes, masks and weapons. Walk up to the trunk of a stopped, unoccupied car to swap gear anywhere.
- Compare five models at Coast Motors. The Comet has tight steering, the Bulldog handles dirt, the Viper GT is quick on pavement, the Zenith RS has the highest top speed and the Rally X accelerates fastest. Pick up purchases at any garage you own.
- Visit a home to upgrade to Marina Loft or Sunset Villa for a garage, new spawn point and more maximum health. Switch between owned properties from the home menu.

## Build

The checked-in `index.html` and `art/` directory are ready to serve from the root of the main branch with GitHub Pages. To rebuild with a recent Node.js version, run `npm ci`, `npm test`, then `npm run build`. Use `node build.mjs --single standalone.html` to embed the art and fonts for offline solo play.

The game uses Three.js and PeerJS. See [third-party notices](NOTICES.txt) for library and typeface licenses. The title illustration was generated for Crime Together with OpenAI image generation.

