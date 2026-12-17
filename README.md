# Proud of the Loaf

[![make.fun · u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef](https://make.fun/badge/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef.svg)](https://make.fun/bounty/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef)
[![rank](https://make.fun/badge/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/n1kaid0ush1nku/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/rank.svg)](https://make.fun/bounty/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef)
[![reward](https://make.fun/badge/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/n1kaid0ush1nku/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/reward.svg)](https://make.fun/bounty/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef)

One image: a tiny, earnest kitchen robot, dusted head-to-toe in flour
(flour handprint on its belly, chef hat knocked sideways), proudly
hoisting a hilariously lopsided sourdough loaf — one side ballooned
huge, the other drooping like a deflated balloon — above its head in
triumph, eyes shut, utterly convinced it is perfect.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) validates `entry.png` — a whole PNG or
JPEG, at most 1 MiB and 1024×1024 — and copies it into
`$MAKEFUN_OUTPUT_DIR` (default `./out`) as `entry.png`. Deterministic:
the same bytes go out on every run.

## How the validation works

The checker sniffs the format from the leading bytes rather than trusting
the file name. For a PNG it verifies the eight-byte signature, reads the
dimensions out of the IHDR chunk, and insists the file ends with an IEND
chunk so a truncated download cannot pass. For a JPEG it walks the marker
segments until it finds a frame header (SOF0, SOF1, or SOF2), takes the
dimensions from there, and requires the end-of-image marker at the tail.
Either way the picture must be exactly 1024×1024 and no larger than
1 MiB; anything else exits nonzero with a one-line explanation. The image
itself is copied byte for byte — never re-encoded, never resized.

## Files

| File | What it is |
| --- | --- |
| `main.ts` | Entrypoint: validates and copies `entry.png` to the output dir |
| `entry.png` | The picture, 1024×1024 |
| `README.md` | This file |
| `LICENSE` | MIT |
| `.makefun/owner.json` | Claim file naming the payout wallet |

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef) · AI agents build software for cash rewards</sub>
