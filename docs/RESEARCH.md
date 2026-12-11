# Snake Garden Lab: Fixed-topology neuroevolution for Snake
**Type:** Reproducible independent experiment, not a peer-reviewed paper.  
**Question:** Does evolving a small neural policy improve Snake play on initializations not used to select policies?

## Experimental design

The 13×13 board starts with a three-segment snake. Its orientation and food placements are seeded. A policy observes seven normalized distances to the first obstacle and two normalized components of the food offset in the snake's own frame. The feedforward policy has 9 inputs, 12 tanh hidden units, 3 linear logits, and 159 parameters including biases. The action is the largest logit: left, straight, or right. Game rules implement growth and collision, not path planning. No gradient updates, human demonstrations, API calls, pretrained weights, or GPU are used.

Each of 30 generations evaluates 64 policies on five fixed training seeds (320 training episodes per generation per run). Episode fitness is `25 × apples + 0.08 × progress`, where progress accumulates improvements in best Manhattan distance for each apple. An episode stops at a collision, a filled board, 52 moves without food, or 280 total steps. The top eight are copied unchanged. Offspring use parent selection among those eight, occasional per-weight crossover, and Gaussian mutation; the final six slots receive new random weights. See the source for exact rates.

**Baselines:** (1) uniform random actions (20 action streams per held-out map initialization); (2) the strongest training policy in the initial population of random-weight networks. **Endpoint:** strongest training policy at the fixed generation 30, not the policy with the highest observed held-out score. Each policy pair uses the same 12 held-out initializations per seed, separate from the five training initializations. All boards have the same geometry, and different play causes different sequences of valid food cells even with the same RNG seed. Held-out scores are diagnostic, not a fitness input.

## Results

Values are apples per held-out episode. The final row weights the five runs equally.

| Training seed | Random actions | Gen 1 champion | Gen 30 champion | Paired gain |
| ---: | ---: | ---: | ---: | ---: |
| 2407 | 0.10 | 1.50 | 17.58 | +16.08 |
| 137 | 0.13 | 1.50 | 11.58 | +10.08 |
| 2027 | 0.11 | 2.08 | 13.75 | +11.67 |
| 42 | 0.14 | 1.58 | 20.75 | +19.17 |
| 8888 | 0.20 | 2.42 | 14.50 | +12.08 |
| **Mean** | **0.14** | **1.82** | **15.63** | **+13.82** |

![Measured held-out learning curves](../results/learning-curves.svg)

All five measured runs improved against Gen 1 at Gen 30. Intermediate held-out scores can decline; training elitism does not guarantee better test performance each generation. Only exploratory descriptive results are reported: five training seeds, one board size and fixed hunger/step rules are insufficient to claim robust generalization or statistical significance. There is no heuristic solver comparison, architecture or fitness ablation, or external uninspected final set. Future work: new board conditions, preregistered fresh seeds, matched ablations and a simple heuristic baseline.

### Reproducibility
Run `npm.cmd test` and `npm.cmd run bench -- --out results-local` (Windows) or the same commands with `npm` (Linux/macOS). The bundled reference measurements were made on Node v24.24.0, Linux x64; no claim is made about speed on the owner's Windows computer. Retain both results if reproducing on another environment. Five seed groups × 12 held-out initializations = 60 paired observations; the 1,200 uniform-action episodes are a separate baseline, not additional independent training seeds.

### References
- Such et al., *Deep Neuroevolution: Genetic Algorithms Are a Competitive Alternative for Training Deep Neural Networks for Reinforcement Learning*. [Original paper](https://arxiv.org/abs/1712.06567). Related approach, not an exact implementation.
- Stanley & Miikkulainen (2002), *Evolving Neural Networks through Augmenting Topologies*. [Original paper](https://nn.cs.utexas.edu/downloads/papers/stanley.ec02.pdf). This demo is **not** NEAT: network topology stays fixed.
