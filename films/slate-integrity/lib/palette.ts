// The look in one place (README: "the new look"): a clean light studio, flat type, one ink. Every colour of the film's
// engine layer is here; the Blender plates are made to the same three values (blender/lib/studio.py).
export const P = {
  ground: '#F5F5F7',    // the studio's ground: the plate's background
  ink: '#1D1D1F',       // type, the highlight boxes, the lines
  secondary: '#6E6E73', // secondary type
} as const;

/** The 1920x1080 frame: the left column of type beside a tablet that sits to its right, the label band above, captions below. */
export const L = {
  W: 1920, H: 1080,
  col: { x: 112, cy: 500, w: 690 },   // the type column (left aligned), its block centred on cy
  labelY: 58,                         // the label band: one plain line above the tablet
  captionY: 1006,                     // the caption band: one plain line (two at most) below it
} as const;
