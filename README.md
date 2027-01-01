# Busline India

A passenger bus tycoon game for the browser. Start with ₹1,25,000 and either six starting stops or the whole map. Draw your first route from the yellow hub, choose a bus and set a fare. Collect fares when passengers board and pay for fuel, maintenance and crew as your fleet runs.

## Clock and sound

Open the sliders beside Help to choose **Auto**, **Day**, **Evening** or **Night**. Auto follows game time, with twilight, town lights and bus headlights. Set the volume or mute vehicles and ticket sounds, alerts and ambient sounds separately. Preferences stay on the device. Effects are generated offline and pause when the game is hidden.

Local departures run from **06:00 to 18:00** on the game clock, regardless of the visual theme. A Local already underway finishes its leg at the next open stop. Continuing riders keep their paid tickets. Parked vehicles cost no crew wages and resume automatically at sunrise. Express, Luxury and Dining can run around the clock.

## Install in Chrome

Open [Busline India](https://priyakantsahoo.github.io/busline-india/) online in a regular Chrome window. Select **Install app** on the home screen and confirm **Install**. On Android you can also use **⋮ → Add to Home screen → Install**.

After the first online load, you can launch and play offline. Saves stay on this device in the browser profile you used. Clearing site data removes them.

## Play offline from a file

Download [Busline.html](./Busline.html) using GitHub’s **Download raw file** button and open it in a modern browser. The file includes the game, icons and typeface. Progress is saved in browser storage. Use the same browser and file location to resume.

## Play on a phone

Zoom in to see passenger counts and boarding receipts. They disappear below 1.2 map pixels per kilometre so you can see the whole network.

Drag the map with one finger and pinch with two to zoom. Tap **Draw route**, then tap city nodes in order. The first route begins at the hub. Use **Undo** to remove the last stop or **Choose bus** to launch service.

Swipe up on the bottom handle or tap **My network** to open Routes and Fleet. Tap the chevron or swipe down on the heading to return to the map.

## Build a network

- Pick one of six multi-state networks. The hubs are Bhubaneswar, Delhi, Mumbai, Bengaluru, Nagpur and Guwahati. Each map has its own save. Saves for the previous maps remain in browser storage and cannot be resumed on the new layouts.
- Every six game hours, each town meeting its arrival target with short enough waits earns a growth point. The first point opens a stop. Later stops require two to four points. The nearest hidden destination to a growing town opens, at most one per review. A green ring marks it until the next review.
- Find the newest stop and progress under **Routes** or **Economy**. Only open towns host festivals. Older full-map saves keep their existing stops. Start a new game or reset to play with gradual expansion.
- **Along the route** shows each leg’s bridges, forests, valleys, tunnels, lakes and desert roads. Select a bus to see the current and next feature. Terrain follows the schematic route and uses approximate geographic corridors. Speed and running costs are weighted by distance on each surface. Open road on legs of at least 75 km uses highway rates. Bridges cost ₹60, lake crossings ₹80 and tunnels ₹100 each way.
- Connect residential circles, trading squares and tourist triangles. The starting hub is a free interchange. Each other interchange costs ₹4,000–₹7,000 per activation, depending on city size. Disabling one provides no refund.
- Open **Demand** to find crowded stops. Assign idle buses or turn on automatic fleet management for a route.
- Select **Set fare** to preview how a premium changes ridership and operating profit. **P&L** shows actual results.
- Check **Economy** for each town’s growth target. Passenger origins count even when a journey involves a transfer.

Distances use approximate city coordinates. Prices, schedules and demand are game mechanics.

## Round trips

Use **Fleet → Assign idle buses** or **CEO board → Team** to dispatch several coaches together. Pick a route, start, turnaround and 1–99 rounds per bus. Use 0 for ongoing service. At least one stop must be a route endpoint. A–B–C–B–A counts as one round. The bus follows the original track, serves B on its return and rejoins the idle fleet after its last round.

Route managers can add one to six rounds to cover profitable demand on a busy section while keeping a regular service on the full line. Open **Plan round trips** on the route to make your own assignment.

## Company bank

Open **CEO board → Bank** or **P&L → Bank**. Only the CEO can borrow. Choose 7, 14 or 30 days, enter a whole rupee amount and review the instalment, total interest, adjusted final payment and combined next debit. Choose **CEO cash** for expansion or **Cover overdrafts** to settle the CEO, VP and oldest route deficits in order. Partial rescue loans leave any remaining overdraft clocks running.

- The bank values coaches at current resale prices, response units at 60% of cost and facilities at 65% (40% when overdue). The credit limit is half the asset value plus three times average daily profit after interest. The result is bounded between 20% and 100% of assets and rounded down to ₹100. Outstanding principal reduces unused credit.
- Earnings use the last seven completed game days or the available shorter history. Before the first close the bank uses current profit. Daily interest is fixed at origination at 0.30% for a profit, 0.45% at break-even or 0.60% for a loss. These are game rates. Cash transfers, asset sales and loan principal do not create operating income.
- Payments start at the next midnight, before automatic VP funding. Interest uses remaining principal. Mandatory payments can overdraw CEO cash. Pay off a loan early above the cash floor to avoid future interest. P&L separates interest expense, principal repaid and the net result including previously closed lines.

## Overdraft and bankruptcy

The CEO, VP and every route have independent accounts. A negative balance starts a five-day countdown in simulation time. Partial repayments do not restart it. Restore the account to zero or above to clear the warning. Tap the map warning to review all deadlines or transfer cash. The VP automatically covers route debts when funds are available. Removing a manager or deleting a route transfers its remaining balance to the VP and preserves the age of any outstanding debt.

The first account to remain negative for 120 hours ends the game. The final result stays in that regional save. Use **Home → New game** to start again. New equipment and construction still require available funds.

## CEO board

Open **Routes → CEO board** or **Fleet → CEO board**. You play as CEO Ananya Rao. Open **Team** to meet Vikram Sen, VP of Engineering & Maintenance, and the route managers. New lines report to you through their route manager. On older saves, **Team** lets you appoint managers on manual lines. You can take back control at any time. Existing purchases and assignments carry over. Old automatic purchase, sale and construction permissions expire.

- **Commercial** groups new and second-hand bus orders, workshop cover, spares and response vehicles. Only the CEO can buy equipment. Approve response vehicles individually or together. Direct purchases in Fleet are CEO actions too.
- **Midnight transfer** moves 15% of closing CEO cash above the floor to the VP by default. Select 0–50%, a protected floor and a cap on automatic transfers (₹1,00,000 by default). Unspent funds carry forward. The day-end report records cash movement, transfers, operating work and pending requests.
- **Fund VP** transfers cash immediately up to the amount available above the floor. Leave the amount blank to meet the VP’s outstanding request or type a one-time grant. **Reclaim VP cash** returns a specified amount or the full unassigned VP balance. P&L shows total cash across all three accounts. Transfers do not change profit. Older saves fund outstanding allowances once from available cash above the floor.
- **Procurement by route** groups spare, regular, workshop and response vehicles. Bulk orders cover active requests. You can defer a route's orders for six hours or decline until the next game day. The Standard Coach payback estimate assumes 30 potential passengers per trip and the current premium.
- **Team** shows route profit, margin, queues and service quality. Quality is the share of passengers boarded within 60 game minutes, counting overdue riders still waiting as missed. Managers with positive profit and at least 85% quality earn a Strong review. Set the cash floor and spare policy here.
- **Operations** shows pending requests, completed work, reserve health policy and route petty cash. The VP checks technical proposals against experience and location need. Station facilities, interchanges, maintenance bays, chargers, reserve coach servicing and response vehicle upkeep draw on the maintenance allowance. Direct CEO requests bypass the payback limit but still need funding. Older pending facility requests at managed stops are reassessed. Essential inspections, reserve servicing and response vehicle maintenance can overdraw the VP account.
- **Facility returns** use up to three days of local paid trips, unserved demand and running costs. After 12 hours of observation, the VP chooses at most one automatic build every six hours, ranked by estimated daily gain after upkeep per rupee invested. Payback must fit within 30 days, or 14 days when average earnings fall below daily loan payments. Overdrafts or a loan payment that would breach the cash floor pause automatic construction. Held proposals appear with their reasons in Operations and add nothing to the VP funding request.
- **Route managers** run services and request equipment and facilities. The VP targets route balances based on fleet size, wear, passenger volume, trip cost and past spending. At funding, overdue work comes first. Up to 25% of remaining funds goes to route requests before direct CEO orders. Automatic builds also protect route wallet targets and one day of upkeep. Every 15 minutes the VP reviews site requests, services and route shortfalls. Repairs, service, relief, refunds and penalties debit route wallets. The VP repays overdrawn routes first, oldest debt first. Idle EV charging waits for route funds. Unused route cash returns to the VP when a manager leaves.
- **Dynamic premium** is enabled by default for managed lines. Each hour the manager compares fares for waiting passengers and can move the premium by ₹0.10/km within ₹0–3/km. Long waits or light demand encourage lower fares. A fare increase needs at least 90% projected occupancy in the busier direction, at least 80% average observed load on the latest legs when available, and more revenue without reducing projected passenger numbers or passenger-km. Forecasts use current queues, actual ticket acceptance, stop policies, section boundaries and seat reuse. A manual fare change pauses dynamic pricing. Turn it back on from the route manager panel.
- **Service and departure** decisions prioritise occupied seat-km at turnarounds, with projected earnings breaking ties. Below 60% load a managed bus can wait until the next 15-minute demand wave, up to 15 minutes empty or 8 minutes with riders. Transfers, long waits and strong demand release the bus early. Crew costs continue during the hold.
- **Plan inter-route trips** in a route manager’s panel. Two managed routes must share a stop. Choose the proposing route’s terminal, a junction, a partner stop and 1–99 rounds. The bus follows both tracks and retraces the path home. Through riders buy one ticket using the proposing premium. That manager covers driving costs and receives all outbound ticket income plus half of return ticket income. The partner receives the other half. Both reports include the shares. Managers can propose 1–6 profitable rounds from idle stock when expected outbound seat use reaches 60%. Finish or detach these trips before editing either track.
- **CEO board → Commercial → Inter-route requests** shows projected loads and estimated net earnings per round after the fare split. Approve a specific batch or decline for 24 game hours. Requests expire after three hours. Approval needs an idle coach of the proposed type and an open track. The manager checks the proposing route’s net after each complete round and stops at home on a loss or break-even. A six-hour pause follows. New batches require fresh approval. Trips you schedule directly follow your specified count.
- **P&L → select a route** separates inter-route results already included in the totals. Each direction’s occupancy is passenger-km divided by seat-km travelled. The proposer keeps onward fares and half the return fares, less driving, crew, toll and other direct bus costs. The partner earns the remaining return share. Fares reflect refunds. The latest five batches show individual results. Older saves begin tracking active trips on upgrade and skip the first partial round for profitability decisions.
- Dedicated repair vans, charging vans and ambulances can stage at recommended stops. They mobilise in one minute and travel at 105 km/h. The VP spends ₹300 from the maintenance budget for service every five days. If a vehicle is busy or overdue, contractor services remain available.
- Draw routes yourself and choose a starting bus or **Assign manager** to use an available idle coach. Otherwise the manager can request vehicles on the board. Change map growth under **Team**. Tap a new-stop notification to extend an existing line.

- Managers compare service classes for idle coaches, prioritise longer waits and check whether inbound seats will reach the stop within 15 minutes at an acceptable fare. Managed optional stops pick up waiting riders after 30 minutes. A crowded stop or a 45-minute wait can waive departure spacing. Six or more overdue riders across a further 30 minutes trigger a capacity request if idle coaches cannot cover it. The manager report shows current action, overdue count and longest wait.
- Every 15 game minutes, enabled routes compete for idle coaches by estimated net earnings per hour. The manager considers directional queues, willingness to pay, available seats, EV incentives, energy, crew, terrain, tolls and weather. Income is booked at boarding.
- Below 25% combined occupancy and waiting demand for 45 minutes, extra buses finish drop-offs and return to the fleet. Newly reinforced lines get at least 90 minutes. Each active route retains one regular bus. Pinned coaches, route spares and festival reservations stay protected from automatic reassignment.
### Service and pickup rules

Select an assigned bus to see its next visits. A solid green ring marks a stop and a dashed grey ring marks a skip. Stops behind the bus show the return trip. Pan or zoom to inspect the route, or choose **Edit stops** to fit it on screen.

For each optional stop, **Auto** follows service and demand, **Stop** always calls, and **Skip** prevents new pickups and bookings to that stop, even after a long wait. Existing drop-offs and required stops take priority. If every coach skips a town, its passengers may be left waiting. Overrides apply in both directions to that bus alone, survive saving and route manager service changes, and clear when the bus leaves the route. **Reset to Auto** clears them for just the selected bus.

Choose the service on the bus panel. The panel forecasts the next stop using current queues. The bus checks again on arrival. These rules apply to both manual and managed routes.

| Service | Regular pickup stops | Fare supplement per km |
| --- | --- | --- |
| Local | Every open stop | ₹0 |
| Express | Major cities and stops with at least five willing riders in that direction | ₹0.20 |
| Luxury | Major cities and tourist stops | ₹0.50 |
| Dining | Every open stop with meal service onboard | ₹0.35 |

- Every service calls at open endpoints, terminals, interchanges, festival destinations and booked drop-offs. EVs also call at chargers. Transfer passengers, prepaid riders and anyone waiting 60 game minutes in the direction of travel trigger a stop. Capacity, route availability and willingness to pay still determine who boards. Riders can board at a drop-off. Passing a stop saves up to two minutes on the next leg.
- Route managers review onboard service when empty buses reach endpoints. You can still set stop overrides per bus.

## Regional challenges and investments

- Festivals start automatically in rotating towns. The flag counts down the first three game hours and gives six hours of notice between events. There is a reminder an hour before opening. Tap the flag to see the destination or pick a different upcoming event before committing. The standard bonus applies automatically, or select the higher goal before opening.
- Reserve one or more idle buses under **Festival specials**. Cancel a reservation before opening or send more buses while the festival is live. Specials run directly from the hub without a permit fee. Normal fares and operating costs apply. Reaching the bonus target early keeps the service running through closing.
- At closing, specials stop boarding and finish their drop-offs before returning to the idle fleet. Disruptions can delay the return. The temporary route disappears when everyone is back. P&L retains the results. Permanent routes are unaffected.
- Harvest fairs bring a crowd in the first two hours. Craft workshops send groups every 90 minutes. Sports meets draw fans during the first hour and again three hours after opening. Schedule departures around these waves. The game adds travel time for distant destinations.
- Tap a city or open **Economy** to inspect its specialisation. Shift changes, student commutes, business hours and weekend tourism affect demand. Development changes every six hours based on arrivals from qualifying towns and waiting times.
- Open **Station investments** in a city to request a terminal, lounge, restaurant, maintenance bay or charging station. Discounts apply to outbound trips. Powered chargers reduce outbound electric running costs.
- **P&L** includes restaurant sales, tolls, terrain effects and facility savings. Capital investments and festival bonuses sit outside operating margin.

## Used bus market

Open **Fleet → Used bus market** to see two to four individually priced coaches per model at the start of each game day. Use **+** and **−** on several models to assemble one order. Expand a model to inspect mileage, health and repairs or buy an individual coach. A health filter and optional budget apply to the selection. Your checkout shows the affordable quantity and total. The CEO board shares this stock. Unsold inventory refreshes at midnight.

## Fleet requests

**Fleet → Bus requests** lists each active route manager’s estimated purchases. Tap a route to order for that line, or use the yellow **Buy** button to combine all requests. The route order also links to its manager.

Choose **New buses** for matching vehicles or **Second-hand** to mix models from today’s used market. Set a minimum health percentage (70% by default) and an optional rupee budget. Leaving the budget blank uses all cash above the company floor. The game finds the largest affordable batch, then favours the highest combined health and finally the lowest price. Check each coach’s mileage, seats, condition and price before confirming. Used stock refreshes at midnight.

Choose one service for the batch. **Order up to** defaults to the requested total. The purchase button shows the number you can afford and the total price. On confirmation the game checks outstanding requests and cash again, preserves the company cash floor and never exceeds the displayed quantity. Player purchases use company cash independently of operating allowances. Passenger service comes first, followed by workshop cover and spares. Unfilled requests update as demand changes.

- An unstaffed route needs one bus. A full busload waiting triggers a capacity request, with another coach for each additional 42 riders. Extra trips and eligible idle seats reduce this estimate.
- Workshop visits need temporary cover. A managed route uses its ready spare first, then a shared idle bus. The replacement runs the service being covered, even when a Local spare covers an overnight Express. Its original service returns after relief duty.
- **Keep spare buses** targets two reserves per managed route, including deployed cover. The calculation allocates each idle bus only once across all managers.

## Spare buses

- Open **Fleet → Buy new bus** and leave **Idle fleet · Spare bus** selected. Choose any model and onboard service, even before you have a route. Idle buses incur no running costs. Assign them manually later or let them provide temporary cover.
- A bus terminal provides capacity, growth and refund protection. It includes no free coach. Existing terminal coaches from older games join the owned fleet. Manual pins and active rescue calls are preserved.
- Enable **Route manager → Keep up to two spares** on a route to station up to two eligible idle coaches. The shared **Keep spares by default** switch applies to managed routes without an explicit preference. The limit covers standby and responding spares together. Regular passenger buses have no such limit.
- Every 15 game minutes, the company gives routes a first responder before assigning second coaches, prioritising the busiest services. It compares travel times along the track to stops and midpoints, accounting for queues, speed and EV range. A base can be any open stop. Zoom in to see the green **S** badge for parked spares. No terminal purchase is necessary. Turn off reserves or Auto Play to release parked spares. Responding buses finish their duties.
- **MOVE** marks a spare travelling to its assigned stop or returning after an extra trip. Coaches start from their last known stop or the hub. They use the route tracks, joining via the network when needed. The route pays running costs, terrain adjustments, tolls and wages. Empty travel uses the base vehicle speed and rate, adds mileage and drains EV batteries. The P&L shows positioning kilometres and road costs already included in total costs. A green **S** appears only once the spare is parked.
- **PICKUP** marks a spare driving empty to collect a queue. Every five game minutes, the manager checks whether riders onboard plus those waiting reach 75% of regular seating capacity. It looks for at least four willing riders in one direction beyond seats arriving shortly, with someone waiting five minutes. A spare must be within 15 minutes. **EXTRA** marks the paying trip. Fares accrue only on boarding. One spare at a time can make an extra run per route. It returns to its base when the last rider gets off. The manager gives emergency calls priority.
- On a breakdown or accident the closest eligible spare by travel time responds, then additional spares if seats are missing. Each route’s reserved buses stay available only to that route. Look for **SPARE** and the ETA in alerts. Mileage and operating costs accrue. Riders transfer without paying again.
- Open **Fleet → an idle bus → Spare terminal** to manually pin a bus at a terminal. Select **Auto** to return it to the shared pool. Unassigned buses can still cover workshop visits and provide temporary service.

## Fleet care and resale

- Open **Fleet → Used bus market** for daily offers. Compare odometers, condition, repair history and prices. Purchased buses enter the idle fleet. Assign them to an existing route or select one when launching a new line.
- Select a bus to check its breakdown risk per 100 km. Service is due after **10,000 km or five game days**, whichever comes first. Completing workshop service resets both counters. Existing saves keep their mileage and start the five-day timer on first load. Passengers finish their trips first, then the bus returns automatically after 90 game minutes. A maintenance bay on the route halves that time and cuts the bill by 25%. Idle buses use the hub workshop.
- Breakdowns and accidents incur a penalty of 20% of the actual refunds. The route ledger shows net fares and includes the penalty in costs. A breakdown requires 75 game minutes of work after the repair van arrives and costs ₹700 plus 4.5% of its new price. Roadside repairs keep passengers aboard and do not replace scheduled servicing. Lifetime mileage and breakdown history affect resale value. Detach a bus to sell it individually. Deleting a route sells its assigned buses at their current values.
- City Mini, Standard Coach, AC Cruiser and Double Decker each offer an electric version for 25% more upfront. The original Electric Coach remains available. Each variant keeps its counterpart’s seats, speed and ticket rate. Small map vehicles show route colour and occupancy. Look for the short Mini, panoramic Cruiser with twin roof fans, taller Double Decker with two window rows and the green lightning bolt on electric models.
- Electric buses earn a **15% boarding bonus** on paid tickets. P&L includes the bonus in fares. Refunds reverse the same proportion of the bonus. Prepaid rescue transfers earn no extra bonus. Base running costs including normal charging are half the conventional equivalent, before service extras, staff, terrain, tolls and station discounts.
- With an EV in the fleet and a route operating, 20% of disruption rolls cause a **45–120 minute power outage** at the hub or a charging station. Look for a crossed red charger at passenger zoom or check Service alerts. Charging there pauses and resumes without a second fee. Vehicles with range can continue. Charging vans dispatch from other powered stations. A depleted coach waits if none are available.
- Electric coaches have 360 km of full range. They charge automatically at the hub or charging stations below 50% or before a leg longer than their remaining range. Fast charging costs ₹2 per kilometre of range restored. Idle coaches can charge at the hub. Running out elsewhere requires a ₹650 mobile recharge and 100 minutes of charging after the van arrives.
- Saves from before fleet care keep their buses. Previously boarded riders without a recorded ticket amount are excluded from refunds until their next paid ride. Pre-owned age before purchase is estimated at 500 km per game day. Unrecorded odometers start at zero and electric coaches start fully charged.

## Roadside response

- Repair vans and ambulances leave the nearest open maintenance bay. A stranded electric bus calls the nearest open charging station. The regional hub provides both services. Building facilities closer to distant routes shortens waits.
- Thunderstorms block one stretch. Buses serve open stops up to the barrier and wait at the nearest safe stop. Coaches already past the barrier continue. A fire truck leaves the closest open town and sets up a barrier on the affected route. Station floods also get a fire truck. Rain and fog only slow traffic.
- Tap a flashing vehicle or open **Service alerts** for its base and arrival time. Response vehicles follow the shortest path along the bus tracks, retracing the same path home. An isolated base connects to the nearest reachable stop via a solid access road. Emergency crews travel at a simulated 90 km/h with a two-minute dispatch allowance. Work starts on arrival. Vehicles return to their original stations while traffic resumes. The game saves dispatches and return trips.

## Service alerts

- **Fleet → VP auto service** shows the company policy for each bus. The VP replaces old personal schedules, including manual-only settings. Service is due at the first of the health threshold, 10,000 km or five days. The base threshold starts at 30% and increases with VP experience. Reserves receive five extra points and repeat repairs add ten, capped below the best health a bus can recover. Service costs 2.5% of the new price plus ₹15 per missing health point before depot discounts.
- Keep spare buses idle to cover workshop visits, accidents and breakdowns automatically, even on manually run routes. A relief bus finishes drop-offs before returning to the fleet. Accident repairs cost ₹1,500 plus 8% of the new price, take 180 minutes after the ambulance arrives and apply the same fare refund and penalty as a breakdown.
- Open the map alert to see the affected buses, routes and towns and time remaining. No service starts or ends at a closed stop. Through buses skip it and keep passengers aboard for the next open visit. Buses at that stop or approaching it as a terminal must wait.
- Rain and fog reduce speed and double accident risk. Service resumes automatically when the road reopens.

## Disruption costs and service income

- A fire dispatch for a roadblock or flood costs ₹300 plus ₹15 per outbound kilometre, once per incident across all affected buses.
- Each rider gets a fraction of their remaining paid fare back, calculated as `1 − 2^(−minutes / 60)`. That means 29.3% after 30 minutes, 50% after an hour and 75% after two hours. The clock stops at spare pickup or crew arrival, whichever helps that rider first. At roadblocks the clock runs from the safe stop until fire response or reopening. Weather refunds carry no extra penalty.
- A terminal and a maintenance bay on the route each reduce the refund by 10%, once per facility type. With both, an hour costs 40% of the remaining fare. Closer responders also reduce the wait.
- **Service P&L** tracks jobs, revenue, cost and profit separately for maintenance, charging and spare buses. Player-built bays and chargers incur direct costs of 70% of fees. Spares earn ₹250 per call plus ₹10 per rescued passenger and reimbursement for rescue travel. They incur ₹100 overhead plus travel costs. Company totals cancel internal transfers and keep direct costs.

## Run locally

Use Node.js 22 or later and npm.

```sh
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). To run the simulation tests and rebuild the standalone file, use Python 3 and the following commands.

```sh
npm test
npm run build
python3 offline.py
```

For the browser checks, run the local server and use `node check.mjs` in a second terminal. These tests expect Chromium at `/usr/bin/chromium`.

## Build the installable app

Run `npm run build:pwa` to rebuild the standalone file and package the app in `dist/`. Publish the contents of that directory over HTTPS. The service worker and manifest use relative paths so the game can live under a repository subdirectory.

With the local server running, open [the PWA](http://localhost:3000/dist/) or run `node pwa/check.mjs` to test installation eligibility and offline saves with Chromium.

Run `node mobile.test.mjs` against the local PWA to check touch gestures, route creation, fleet details and rotation.

## Third-party credits

The game uses [Lucide](https://lucide.dev/) icons and [Nunito Sans](https://github.com/Fonthausen/NunitoSans). See [third-party notices](THIRD_PARTY_NOTICES.txt).
