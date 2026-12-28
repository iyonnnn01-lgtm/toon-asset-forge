# Script and pacing (measured from all 11 reference videos, about 2,500 captions)

## Shape
1. **Hook (first 3 s)**: a condition that already pays off, then immediately break it: "If you do X, you have a Y. But ..."
   (one video instead opens by denying the obvious: "this is not a ...").
2. **Chain**, repeated 8-14 times: problem ("but ...") -> fix ("so you ...") -> name it ("that's the X", big label).
   A new turn about every 5 s (median 4.8 s, mostly 3.4-8.4 s). Every fix creates the next problem.
3. **Correct a wrong assumption** now and then ("wrong", "relax, he's not ...") and give the real fact in one sentence.
4. **Ending**: no summary, no call to action. Either a half sentence that leads back into the hook (seamless loop),
   or a one-line twist that reverses who is in control, or a hand-off to the next video.

## Voice
- Second person, present tense, concrete verbs, short clauses. About 3.4 words/s in English with almost no dead air;
  aim for 2.6-3.0 in Indonesian (storyboard `speed`, default 200 for espeak).
- Captions: 1 word 65 %, 2 words 35 %, never 3; median 5 characters; about 0.3 s each.
- When a big label names something, the caption for that word is usually hidden (done automatically).

## Sound
No music bed: narration and short effects only, with a soft chime on the naming label.

## Check
`python3 scripts/tts_words.py board.json -o vo.wav` (on a copy) then `python3 scripts/lint_script.py board.json`.

Write your own topic, wording and characters; use the structure, never another creator's sentences.
