# Direct manipulation standard

Use a single mathematical state for the displayed object, formula, trace and result. Prefer dragging the object, moving a divider, tapping a face or moving a slider when that expresses the mathematical intent. Expose an equivalent keyboard or tap operation. One intent should take one drag, click or input wherever feasible.

Use Pointer Events for custom drags, pointer capture during gestures and a noninteractive ghost for feedback. Check the actual destination on release and apply one state change. Highlight valid destinations, restore the original state on cancellation/invalid release, and announce meaningful mathematical errors without a modal. A post-drag click must not trigger a second operation. Restrict touch-action suppression to draggable objects.

Record a teacher interaction budget before acceptance. Include valid, invalid, repeated and cancelled operations. Make undo, redo and reset restore the whole mathematical state, including outputs. Test language switching mid-operation. Prefer one math action to adding controls or confirmation steps.

Use the common lab shell and controls. A visual update must preserve keyboard focus, touch targets, drag state, language preference and answers. The mathematical object should remain legible throughout a drag.

## Progressive Reveal

Keep the mathematical object and its input controls available from the start.
Apply each disclosure with a single action. Keep labels and supporting lines
for the current relationship focused on that relationship. Preserve input,
viewpoint and practice state while the teacher reveals or conceals an overlay.
Calculate visible evidence from the current model on every drag, including when
a prerequisite such as parallelism stops holding. Record mathematical changes
in Undo and Redo. Reset restores the starter geometry and clean presentation.
