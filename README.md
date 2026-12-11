<p align="center"><img src="assets/garden-cover.png" alt="Pixel-art orchard at sunset with a small green snake" width="100%"></p>

# Snake Garden Lab

> Can a neural network learn to play Snake without being told how to move?

I built a little pixel-art orchard to find out. The snake sees seven obstacle distances around its head and the direction of the apple. Its neural network chooses left, straight, or right from that snapshot alone. There is no hand-written route to the apple and no memory of previous moves. The board still enforces the usual movement and collision rules.

## Same board, two generations

![Actual simulation snapshots of the Gen 1 and Gen 30 champions on the same held-out board](assets/same-field.svg)

Both snakes start from the same held-out board initialization for training seed 2407. These frames come from the simulator at move 42, or at the end of the episode if it finished earlier. This is one replay, not the overall result.

## What changed after training?

| Policy | Mean apples per episode |
| --- | ---: |
| Uniform random actions | 0.14 |
| Generation 1 champion | 1.82 |
| Generation 30 champion | 15.63 |

The comparison uses five training seeds and 12 held-out episodes per seed. Champions were selected on training episodes only. Held-out scores can dip between generations, so the graph shows the actual measurements rather than a smoothed trend.

![Measured held-out learning curves for five training seeds](results/learning-curves.svg)

Read the [experiment and limitations](docs/RESEARCH.md), explore the [per-episode results](results/per-map.csv), or grab the [summary as JSON](results/summary.json).

## Run it locally

Use **Node.js 22 or newer**. No package installation, GPU, or API key is required.

```bash
npm test
npm start
```

On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution is restricted. Open **http://127.0.0.1:4173/**, press the main training button, and switch between the initial and latest champions to replay the same board. The app interface is in Thai.

To reproduce the benchmark without overwriting the bundled results:

```bash
npm run bench -- --out results-local
```

## How it learns

```text
Current board observations -> 9-12-3 neural network -> left / straight / right
64 policies -> score on 5 training episodes -> select, recombine, mutate -> next generation
```

| Path | What it contains |
| --- | --- |
| `dist/` | Snake simulator, fixed-topology neural network, browser worker, and replay UI |
| `scripts/` | Local server and reproducible benchmark |
| `test/` | Tests for collisions, sensor inputs, seeding, and held-out evaluation |
| `docs/` and `results/` | Research notes, charts, and raw measurements |

This is an educational experiment, not an optimal Snake solver. The network topology stays fixed, so the method is not NEAT. Visual and experimental inspiration: [@watchailearn's Snake reel](https://www.instagram.com/reels/DgxmBj7MeeY/). The implementation and pixel art in this repository were made separately for Lets me dev.
