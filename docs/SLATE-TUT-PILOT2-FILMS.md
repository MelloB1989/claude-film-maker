# Slate guides 6 and 8 in the pilot's style

These films are made with `blender/pilot2/`, in the same style as the pilot (guide 7). Each film has one film file:

- `films/slate-tut-tools.py`
- `films/slate-tut-help.py`

The screens are agent-06's bench shots plus shots-1206. The VO is the films' own ElevenLabs takes, all in the same voice.
On the screens, the Android screen-recording pill (green, top right) is covered with the matching corner of the header from another shot.

## Guide 6: Tools (94.2 s, 14 shots)

The stylus taps only where the next screen shows the result:

| Tap | Result |
|---|---|
| Pin shape | macro shot |
| Protractor | the protractor on the page |
| the calculator's button | the calculator opens |
| MODE | its list |

Everywhere else the stylus hovers over what the voice names, or rests:

- the six shapes
- the Select button and the picture's corner square
- the bar and Undo
- the text bar's size, bold, italic and Done
- SHIFT, DEG, RAD and History

On "Drag corner to corner" the cut is the drag: the nib lands where the rectangle starts, then the frame cuts to the drawn rectangle with its size badge.
"Start a pen line" works the same way: the nib sets down at the ruler's left end, and the cut on "rules" lands on t-ruler-line.

Changes from the old film:

- L07 is re-voiced as "Some exams add a protractor, set square or compass. Pick one from Instruments, and it lies on your page." The protractor shot shows no angle badge, so the old line ("shows the angle as you write near it") was not on screen.
- Select uses q-copied, the current app. That screen's Copy, Cut and Paste are greyed out because the selected item is a picture. The VO only says the bar is there, so the stylus hovers above the bar and taps none of it.

## Guide 8: When something goes wrong (70.8 s, 14 shots)

The stylus acts only in the pen report. Each of these taps cuts to the screen it opens:

- Menu
- My pen isn't working (the macro)
- a touch on the cover
- My pen works again

The covers and banners (credit, reconnecting, paused, left, raise your hand) arrive by themselves, so the stylus stays away and each is one held frame.

h-left has the red "Exam lock off" chip from the bench build. It is real app UI for that state, so it is not painted out.

## Cost rules for every film (see blender/pilot2/README.md)

- Teaching shots render at 32 spp with OIDN.
- Each farm job renders one span of a shot. The span runs from the last still frame before the stylus moves to its last moving frame. Frames outside the span are held in assembly.
- The beauty shots render at 128 spp.
