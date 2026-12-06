# Slate guide 1, "Sign in and start": as rendered on the pilot pipeline

Film file: `blender/pilot2/films/slate-tut-start.py` (10 shots, 2682 frames, 89.4 s; 1294 rendered, the rest held).
Teaching shots 32 spp, opener and end card 128 spp, all on farm `pilot` (23 jobs, submitted before the one-job-per-shot rule).

## Script (lines marked * re-voiced: same ElevenLabs voice, model eleven_multilingual_v2, speed 0.95, settings)

| # | VO | Why |
|---|----|-----|
| L01 | Here is how you sign in, check your face, and start your exam. | kept |
| L02 | Sign in with your roll number. That is all Slate asks for. Then tap Continue. If sign-in has not opened, Slate counts down. | kept |
| L03 | Roll number not on the list? Check it and try again. | kept |
| L04 | Next, look at the front camera and keep your face in the oval. Slate tells you what to fix. Hold still for a second, and the photo is taken by itself. | kept |
| L05 | It may ask you to blink slowly, or turn your head. | kept |
| L06* | If the photo does not match, Slate shows your tries left, and looks again. If the camera has trouble, raise your hand, and your invigilator will help. | no clean screen with Call my invigilator (all carry the dev test-face panel), so no tap is named |
| L07 | In the lobby, check your name, hall, room and seat. Not you? Tap Not you, sign out. | kept (the stylus points at it; no tap, so the sign-out dialog is not opened) |
| L08* | Check your pen: write your name in the box. Your palm can rest on the screen. Left-handed moves the tools left. | no real "Pen working" screen |
| L09* | Tap Tablet info. It shows the exam server, battery and pen. | the old take said Wi-Fi; the screen (tablet-info-lower) shows Exam server, Battery, Pen |
| L10 | Then wait. Nobody taps Start. The paper opens on every tablet at once. Until then, you can practise with the tutorial. | kept |
| L11 | If your paper opens late, the end time does not move. | kept |
| L12 | Remember: roll number, then face. Nobody taps Start. Anything wrong? Raise your hand. | kept (end card) |

## Screens (2560x1600, real)

s1-01-signin, s1-02-signin-countdown, s1-03-roll-error, s1-08-lobby, tablet-info-lower, s1-11-countdown,
s1-12-late-banner (shots-1206), and the 1 Dec face check (slate-native tools/explainer-video/shots/03-face-check.png)
with its institution band painted out. The shots-1206 face screens (dev test-face panel) are not used. No screen is in
this repo.

## Sound

The film's temp bed (film-temptrack cinematic, seed 1, 80 bpm, 89.4 s), lifted under the end card; foley: the shared
library's pen_tap/0 on the five taps. Mix -15.9 LUFS integrated.
