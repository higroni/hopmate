# Hopmate
Ride chess pieces as a ladybug in a three-minute arcade puzzle. Each piece can be used only once. Ride to the marked tile and hop through the door.

[Play on GitHub Pages](https://higroni.github.io/hopmate/) · [Original game](https://skok-mat-bubamara.smartpika32.chatgpt.site/)

![The ladybug riding a rook with its legal destinations highlighted](assets/hopmate-gameplay.jpg)

## Local play
With Node.js 22.13 or newer, run `node start.mjs` and open http://127.0.0.1:8080. No npm installation is required. Local scores persist in data/hopmate.sqlite. See PLAY.txt for LAN play.

## Hosting
GitHub Pages serves the browser build under docs/. The hosted leaderboard and round validation use the shared Worker and D1 database. The portable local version uses the same game API with SQLite.

Run `node scripts/verify-game.mjs` to test the level catalog, moves, scores and leaderboard.
