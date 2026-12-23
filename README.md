# Novum

An intelligence test with no questions. It watches what you do when you don't know.

**Play it: https://amogh-code.github.io/novum/**

![Novum](shots/take.jpg)

Built by Amogh Sai Krishnan. [All my cool projects](https://amogh-code.github.io/)

## The idea

A brain recognises a pattern in about 150 milliseconds. Intelligence is what it does when there is no pattern yet: guess, try to break the guess, keep what survives.

| | | What it watches |
|---|---|---|
| Propose | Ask | how much each of your probes could have told you |
| | Imagine | whether you can run a past that never happened |
| | Break | how long you repeat an idea that has failed |
| Attack | Let go | whether you can tell noise from real change |
| | Cause | whether you reach in, or trust what beats together |
| | Doubt | how sure you were against how right you were |
| Keep | Build | whether you turn steps into tools, and tools into bigger tools |
| | Teach | whether another mind can learn from you |

One gesture does everything: where you point is what you believe, how far you reach is how sure you are, the centre means "I don't know".

Each world has a solver that sees only what you saw. The score is how much of its information you got. The three groups are multiplied.

## Run it

No build step and no dependencies. Serve the folder and open it:

    python3 -m http.server 8000

`npm test` runs the checks on all seven worlds (Node 20 or newer).

## Inside

- `src/stage/gl.js` the shader: tissue, study evidence and pressure become optical delay, and delay becomes colour
- `src/core/` the gesture as a probability, light physics, scoring
- `src/worlds/` the seven worlds and their perfect players, no drawing code
- `src/play/` what you see and touch in each world
- `src/pages/home.js` the start page: the idea, the gesture to try, a moving example of every game
- `src/stage/demos.js` those examples, shown again before each game
- `src/data/` human brain wiring (68 regions) and worm circuits
- `tools/` the Python that made the brain pictures from the open data

## Data

Brain scan: Edlow et al. 2019, OpenNeuro ds002179 (CC0). Study maps: Neurosynth. Human wiring: Human Connectome Project group average through the ENIGMA Toolbox. Worm wiring: Cook et al. 2019. Typeface: Ysabeau Office (OFL, licence in `assets/fonts`).

## Limits

It is not a clinical IQ and has no norms. It has been checked with automatic players, not yet with a group of people. Build and Break share brain areas with ordinary IQ tests.
