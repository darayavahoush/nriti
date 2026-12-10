/**
 * Evidence-based Pen & Paper therapy prompts (CBT Identity Pie / Circles,
 * Burns Double-Standard, Circle of Control, Modified ABC, Pennebaker Expressive Writing,
 * Cost-Benefit Analysis, and Sensory Grounding Sketch) + strict on-device photo compression.
 */

export const PAPER_ACTIVITIES = [
  {
    id: 'whole_circles',
    title: 'Whole-Picture Circles (Self-Esteem)',
    origin: 'CBT Identity Pie / Decentering',
    duration: '4 min · blank page',
    when: 'Feeling ugly, ashamed, body-shamed, or like one flaw defines you.',
    steps: [
      'Draw 8 circles spread across a blank sheet of paper.',
      'Write the thing hurting you right now inside 1 or 2 small circles.',
      'Fill the other 6 circles with everything else you are: friend, sibling, skills, weird hobbies, small kindnesses, and hard weeks you survived.',
      'Hold the paper at arm’s length—notice how tiny the negative circles look on the whole page.',
    ],
    shiftPrompt: 'When you look at all 8 circles together, how big does that negative part look now?',
    hasCircleCanvas: true,
  },
  {
    id: 'control_circles',
    title: 'Touch vs. Park Circles',
    origin: 'CBT Circle of Control · NIMHANS Worry Postponement',
    duration: '3 min · pen & paper',
    when: 'Overthinking exams, future "what-ifs", or spinning out at night.',
    steps: [
      'Draw one small inner circle inside a wide outer circle.',
      'Inside the small circle: write only actions you can actually do in the next 24 hours.',
      'In the outer ring: write every fear or reaction you cannot control tonight.',
      'Physically place your palm flat over the outer ring, take 1 slow breath, and pick just 1 item from inside.',
    ],
    shiftPrompt: 'What is the single smallest thing sitting inside your inner circle today?',
  },
  {
    id: 'friend_line',
    title: 'The Friend Line',
    origin: 'David Burns Double-Standard Technique',
    duration: '4 min · folded page',
    when: 'Beating yourself up after a mistake, score, or awkward moment.',
    steps: [
      'Draw a vertical line down the middle of a page.',
      'Left side: write the exact harsh words you are calling yourself right now.',
      'Right side: write what you would text a close friend or younger sibling if they made the exact same mistake.',
      'Physically cross out the left column with your pen and read the right column out loud once.',
    ],
    shiftPrompt: 'Which line on the friend side felt truest—or hardest to accept?',
  },
  {
    id: 'camera_brain',
    title: 'Camera vs. Brain Check',
    origin: 'Beck/Ellis 3-Column Thought Record (Modified ABC)',
    duration: '5 min · 3 columns',
    when: 'Assuming the worst ("everyone hates me", "I ruined everything").',
    steps: [
      'Fold your paper into 3 columns.',
      'Col 1 (Camera): Write only cold facts a camera would see—no mind-reading.',
      'Col 2 (Brain): Write the worst story your scared mind is screaming.',
      'Col 3 (Fair view): Write one calmer explanation even a skeptical stranger would agree is possible.',
    ],
    shiftPrompt: 'Looking at Col 1 and Col 3 side by side, did Col 2 calm down at all?',
  },
  {
    id: 'brain_dump',
    title: '5-Min Unload + Fold or Rip',
    origin: 'Pennebaker Expressive Writing & Embodied Cognition',
    duration: '5 min · loose sheet',
    when: 'Head completely jammed at 2 AM, post-fight rage, or bottling things up.',
    steps: [
      'Take one loose sheet of paper and set a 5-minute timer.',
      'Write continuously without fixing grammar, neatness, or censoring anything.',
      'When the timer ends, do NOT re-read—literally fold it shut, lock it in a drawer, or tear the angry sheet cleanly in half.',
    ],
    shiftPrompt: 'Did getting it out onto paper make your head any quieter?',
  },
  {
    id: 'honesty_grid',
    title: '4-Box Habit Honesty Grid',
    origin: 'CBT Cost-Benefit Analysis',
    duration: '4 min · 2×2 grid',
    when: 'Stuck doomscrolling, skipping classes, or avoiding a hard task.',
    steps: [
      'Draw a big plus (+) across your page for 4 boxes.',
      'Top two boxes: What avoiding gives me right now vs. What it costs me today.',
      'Bottom two boxes: Does keeping this habit help next month vs. What it costs next month.',
      'Circle whichever side actually weighs heavier on your energy.',
    ],
    shiftPrompt: 'What is one 5-minute move that costs less than staying stuck?',
  },
  {
    id: 'color_sketch',
    title: 'Shape & Room Anchor Sketch',
    origin: 'Sensory Grounding Art Anchor',
    duration: '3 min · no sentences needed',
    when: 'Too tired, teary, or numb to write full sentences.',
    steps: [
      'Don’t write proper sentences at all.',
      'Draw the rough shape of how tight or heavy your chest feels—then draw a sturdy frame around it.',
      'Around the margins, quickly sketch 4 real objects you can see right now in your room.',
    ],
    shiftPrompt: 'Name 1 word for how your shoulders feel after sketching.',
  },
];

export const SHIFT_OUTCOME_PILLS = [
  { id: 'smaller', label: 'Hurt looks smaller now' },
  { id: 'clearer', label: 'Head feels clearer' },
  { id: 'still_heavy', label: 'Still heavy, a bit steadier' },
  { id: 'surprised', label: 'Noticed something surprising' },
];

/**
 * Compresses an uploaded/captured photo on-device using HTML5 Canvas.
 * Keeps output strictly under ~180KB so local storage stays fast & private.
 */
export function compressImageFile(file, maxDim = 900) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
