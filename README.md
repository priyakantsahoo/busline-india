# Busline India

A passenger bus tycoon game for the browser. Start with ₹1,25,000 and an empty map. Draw your first route from the yellow hub, choose a bus and set a fare. Collect fares when passengers board and pay for fuel, maintenance and crew as your fleet runs.

## Play offline

Download [Busline.html](./Busline.html) using GitHub’s **Download raw file** button and open it in a modern browser. The file includes the game, icons and typeface. Progress is saved in browser storage. Use the same browser and file location to resume.

## Build a network

- Pick one of 12 regional maps, including Odisha, Delhi, Mumbai, Chennai, Hyderabad, Bengaluru and Pune. Each region has its own save.
- Connect residential circles, trading squares and tourist triangles. Mark shared stops as interchanges for transfers.
- Open **Demand** to find crowded stops. Assign idle buses or turn on automatic fleet management for a route.
- Select **Set fare** to preview how a premium changes ridership and operating profit. **P&L** shows actual results.
- Check **Economy** for each town’s growth target. Passenger origins count even when a journey involves a transfer.

Distances use approximate city coordinates. Prices, schedules and demand are game mechanics.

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

## Third-party credits

The game uses [Lucide](https://lucide.dev/) icons and [Nunito Sans](https://github.com/Fonthausen/NunitoSans). See [third-party notices](THIRD_PARTY_NOTICES.txt).
