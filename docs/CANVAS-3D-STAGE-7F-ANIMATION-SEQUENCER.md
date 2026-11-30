# CANVAS 3D Stage 7F — Multi-Clip Animation Sequencer

## Scope
Adds a timeline-based skeletal animation sequencer on top of imported glTF clips. Existing single-clip, blend, and transition controls remain available unless a sequence is present.

## Workflow
- Select a rigged object and choose a clip in the Primary animation clip selector.
- Set segment duration, crossfade-in duration, easing, and optional loop.
- Move the scene playhead and choose **Add Selected Clip at Playhead**.
- Add further segments at later playhead positions. Overlapping segments crossfade; clear the sequence to restore the existing clip workflow.

## Runtime and persistence
- Segments are ordered by start time, capped at 128, and sanitized on Scene JSON import.
- Segment-local time maps the scene segment duration to the source clip duration; looped segments wrap deterministically.
- Overlapping adjacent clips blend transforms with quaternion slerp and morph weights with linear interpolation.
- The same sequence pose is used by the WebGL render and shadow paths.

## Validation
`tests/canvas-3d-animation-sequencer-stage7f.test.cjs` verifies clip playback, crossfade, looping, replacement, and serialization.
