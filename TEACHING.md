# Smoothing, from the hand to the line

Your pen sends a stream of little reports: where it is, how hard it is pressed, and when
the reading happened. Drawing a line through those positions faithfully reproduces the
readings. It also reproduces the wiggles in your hand and the noise in the tablet. A slow
diagonal is a useful way to see them. Glass, grip and drawing mostly from the wrist can
make an unsteady line more obvious. Smoothing processes those readings before they become
ink, reducing some of the unwanted movement.

A live filter balances the latest reading against its recent history. A small disturbance
then moves the line less. But a deliberate movement also takes longer to reach the brush.
The ink follows behind the pen, and sharp turns become softer. Think of the visible cost
as a gap measured in pixels. With the same response time, a fast pen opens a much wider
gap than a slow pen. There is also time delay in the whole input and display system;
this app's gap readout measures only the separation its algorithm produces.

A pulled string feels different. The brush rests at one end of an imaginary tether.
Moving the pen inside its slack area produces no new ink. Once the tether is tight, the
pen pulls the brush along. Our orange circle and line show that relationship. It can be
helpful for tracing a deliberate curve, but it asks you to steer the tether rather than
expect ink directly beneath the nib. It can feel awkward for short marks.

Other techniques make different bargains. Prediction guesses ahead, sometimes overshooting
a turn. An app can instead wait until you lift and tidy the completed stroke; the final
line then changes after you finish. Interpolation joins readings with a curve without
moving the readings themselves. That can make sparse straight segments look less angular,
but it does not remove a noisy position that the curve must pass through.

Pressure is another stream. If its readings bounce near light contact, brush width can
bounce too, even along a perfectly straight path. Smooth pressure to steady the width;
smooth position to steady the path. You may want one without the other. Pressure filtering
can delay a change in thickness without moving the centre of the stroke. The tablet or
driver may already filter your input, so zero in this app means no *additional* filtering.

Start with the Sketch round brush and low position strength. Draw slow diagonals, then
write your name quickly. Raise position strength until the wiggles are acceptable, and
check whether the top of a letter A still comes to a point. Turn it down if little letter
features disappear or the brush feels reluctant. Try pressure separately with light and
firm lines. Use Careful round to keep a second pair of settings for slow work. Switching
back should bring your earlier settings back with it.

For a fair comparison, replay the same recording with each setting. Dashed grey is the
recorded route; the solid coloured mark is the output. Keep an eye on the gap during the
stroke: at lift, this app extends the line to its last received contact, so the finished
endpoint alone hides the lag you felt while drawing. No algorithm can recover a contact
reading the hardware never sent. Our 0–100 scale is our own: filtering uses 1.5 milliseconds
of response time per point; pulled string uses half a pixel of radius per point. The same
number in another app need not feel alike. Keep the lowest settings that solve your actual
problem, and save different choices with the brushes you use for different jobs.

# Seven questions

## 1. Why does a pen display make lag easier to notice?

The tip and the ink share one visible surface, so your eye can compare them directly.
With a screenless tablet, the tip is on your desk while the ink is on the monitor; that
comparison is less immediate. This explains visibility, without proving that the display
has a greater physical delay. The chapter treats extra digitizer delay from compensating
for screen interference as a hypothesis. Its proposed paper-over-screen experiment has
not been performed here.

## 2. Why smooth slow strokes more, and why can that still feel responsive?

Small errors are easier to see when the hand moves slowly; speed can carry the hand past
those disturbances. For a fixed response time, a slower pen also travels fewer pixels
before the filtered output responds. The smaller gap can be unobtrusive. This is a tendency,
not a guarantee: a very strong filter or a large string dead zone can still be conspicuous
at low speed. This app leaves the choice visible to the artist rather than silently changing
strength with speed.

## 3. Why separate pressure and position?

An unstable light-pressure reading affects width, while an unstable location affects the
route. Tying the two controls together makes someone accept a trailing line just to steady
its thickness, or sluggish thickness just to steady its route. Independent controls let
the artist fix the stream that is causing the problem. Pressure-only smoothing leaves all
positions unchanged, although width transitions can still arrive later.

## 4. Why does handwriting expose lag?

Writing combines quick movement with abrupt turns and small meaningful features. A delayed
brush takes a shorter, rounded route through those turns, and can erase the shape of a
letter's peak or little joining stroke. Someone drawing careful line art may move much
more slowly and may welcome the steadiness. A very brief flick can finish before its gap
becomes easy to inspect, so “fast” alone does not fully describe what people notice.

## 5. Where does a starting hook come from?

A flick can land while the nib is still travelling in a direction different from the main
stroke. Those initial contact reports record a small wrong-way movement before the hand
turns, leaving a hook. The chapter suspects that smoothing can amplify the appearance,
but does not establish how much or prove that causal link. A cleaner landing is one way
to reduce the source motion. A filter should not be described as its proven sole cause.

## 6. Which claims are measured and which are believed?

The chapter does **not** provide two instrumented measurements of its own. It explicitly
calls the 10–15% brand comparison observational, and calls the visibility difference
experience rather than a completed controlled experiment. Two numerical results appear
in the linked Position Smoothing page's quantized-input experiment: raw input has 0.279 px
RMS error, and a five-sample moving average has 0.130 px RMS error. These are reported
computational measurements under that experiment's conditions, not new tablet measurements
in the pilot chapter, and we did not reproduce them. Two explicitly tentative claims in
the chapter are that pen displays incur additional delay from noise compensation, and
that smoothing worsens hooks/shoelaces. Neither should be upgraded into a measured result.

## 7. Why keep settings with each brush?

A quick sketch brush and a deliberate inking brush serve different gestures. The first
benefits from prompt tracking; the second may benefit from stronger correction of slow
wobble. Position and pressure response also help define a brush's feel along with its
size and pressure curve. Saving both strengths with each brush makes switching tools
restore that whole choice instead of making the artist rebuild it every time.
