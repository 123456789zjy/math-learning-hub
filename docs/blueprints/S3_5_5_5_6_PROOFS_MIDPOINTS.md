# S3 5.5–5.6 · From a construction to a proof

Instructional designer v1, 2 December 2026. ICY's complete 63-page school S3 Ch05 Notes PDF is dated 21 November 2025. Inspection included all marked diagrams and pp.61–63 summary. The [first chapter handoff](S3_5_1_5_2_QUADRILATERALS.md) records version and school scheme. These sections both appear in the student Notes; the 2026–27 scheme stops its separate period rows at 5.4. Use the school Notes' sequence and original constructions. Required prior learning is parallel-line angles, triangle congruence, the properties and sufficient conditions of parallelograms, midpoint definition and addition/subtraction of collinear lengths.

## Q355 · Choose a route through intersecting figures (5.5)

Route `labs/s3/chapter-05/5.5-parallelogram-proofs/`. Notes pp.42–46 use related quadrilaterals, collinearity, equal segments, auxiliary triangles and perpendiculars. The student must decide which pair of triangles or intermediate quadrilateral will bridge the givens and target. A numerical equality and a green tick cannot replace that decision.

| Field | Contract |
|---|---|
| Initial State | Show a non-rectangular parallelogram ABCD in cyclic order, E on AB and F on CD, with AE=CF given. Segments DE and BF are drawn. Target: prove DE=BF and DE∥BF. Begin with givens only. |
| Student Observation | “Could the target stay true if both marks move? Which subfigure might let you prove the parallelism?” |
| Direct Manipulation | Slide E along AB and F tracks it by equal distance from **C** towards D. Skew the parent parallelogram independently. Students select triangles or trace the four edges of an intermediate quadrilateral, choose statements and attach reasons. Allow independent statements in either order. Provide a counterexample mode that releases F but keeps E and all parent constraints; clear AE=CF marks if the relation fails. |
| Reveal State | Independent disclosures show the selected subfigure, an optional next justified fact, or one completed proof path. Measured DE and BF are a separate numerical check. Keep other routes available. After release, invalidate any line of proof depending on the removed premise. |
| Mathematical Conclusion | An equal segment removed from each of two equal parallel sides leaves another equal parallel pair. Alternatively parent-side equality, opposite-angle equality and the given offsets can establish triangle congruence. The derived quadrilateral supplies both target relationships. |

**Construction and two proofs.** Internally let A=(0,0), B=(8,0), D=(2,4), C=(10,4); E=A+t(B−A), F=C+t(D−C), 0.1≤t≤0.9. At t=¼, E=(2,0), F=(8,4), DE=BF=4. Release F to (4,4) with E fixed: DE=4 while BF=4√2 and the segments cease to be parallel. Constrain the parent to a positive-area parallelogram, draw all coordinates at uniform scale and prevent zero-length subfigures.

- Route 1: AB=CD and AE=CF imply EB=FD by subtraction. EB∥FD from the parent. Thus EBFD is a parallelogram by the single equal-and-parallel opposite pair. Its opposite sides DE and BF are equal and parallel.
- Route 2: in △DAE and △BCF, DA=BC, AE=CF and ∠DAE=∠BCF (parent opposite angles with E,F on their sides), giving SAS and DE=BF. Separately EB=FD by subtraction. The two opposite-side equalities prove EBFD is a parallelogram, yielding DE∥BF. A valid corresponding-angle argument from congruence/parallel supports the same conclusion if the proof checker can establish its premises. Reject assuming EBFD is a parallelogram from appearance or using DE∥BF to prove that same assertion.

**Practice.** Foundation: given AB=10 cm and AE=CF=3 cm, identify EB and FD (7 cm each). Application: construct one complete logical chain for parallelism and identify its sufficient condition. Challenge: rotate/relabel the parent and put M on AD, N on BC with AM=CN; prove MC∥AN and MC=AN. For example AM∥CN and AM=CN prove AMCN is a parallelogram; then MC and AN are opposite sides. Accept any reasoned equivalent order and mark a transfer proof lacking the second requirement incomplete. Test both original proof paths, one circular rejection, a released premise, undo and a clean reset.

## Q356 · Which midpoint or parallel condition did we actually use? (5.6)

Route `labs/s3/chapter-05/5.6-midpoint-intercept-theorems/`. Notes pp.47–53 establish the segment joining two midpoints, its parallelism and half length, including derived parallelograms. Pp.54–55 give the **equal-intercepts** version with three or more parallels on two transversals. Pp.56–60 apply the triangle version: the parallel to one side through the midpoint of another bisects the remaining side. Do not substitute a general theorem statement without the school's two concrete cases.

| Field | Contract |
|---|---|
| Initial State | Triangle ABC with movable points M on AB, N on AC. Omit midpoint ticks, parallel arrows, numeric ratio and conclusion. Give the task to build a rail parallel to BC at half its length. |
| Student Observation | “If I first locate one midpoint, is that enough? Which second constraint could I add instead of measuring another midpoint?” |
| Direct Manipulation | Drag M and N independently with explicit half-position snaps and keyboard ratio entries. Route A places both midpoints. Route B places M at its midpoint then constructs a line through M parallel to BC; its intersection determines N. Let the student free a constraint to find a counterexample. In the **two transversals** case, drag a transversal endpoint to change its slope, or move the middle of three parallel lines while the outer two stay put; construct equal intercepts on one transversal and inspect the other. |
| Reveal State | Show the selected midpoint ticks, an individual parallel/half-length check, or the precise applicable conditional statement. In the transversal view reveal each pair of lengths separately. Once an assumption fails, clear its theorem conclusion; a displayed equality may still hold accidentally and should be labelled only as measured. |
| Mathematical Conclusion | Two side midpoints yield a parallel half-length segment. One midpoint and a constructed parallel yields the other midpoint. Three parallels making equal consecutive intercepts on one transversal make equal consecutive intercepts on the other; lengths across the two distinct transversals may differ. |

**Independent geometric oracle.** For A=(2,6), B=(0,0), C=(10,0), M=(1,3), N=(6,3), MN=5 and BC=10. Keep M fixed and move N to fraction ⅔ from A: the former parallelism fails. Move both to ⅓: MN∥BC and length 10/3, so parallelism alone does not imply midpoints. For three horizontal parallels y=0,3,6, choose one vertical transversal (steps 3,3) and another rising 3 for a run of 4 (steps 5,5). Shift the middle line to y=2 → steps 2,4 on the first and 10/3,20/3 on the second; restore it or move a transversal while keeping the lines fixed. Keep transversals nonparallel to the rails, intercepts distinct, nonzero and inside viewport; keep triangle noncollinear. No coordinate proof is needed from students.

**Practice.** Foundation: BC=14 cm, M,N certified midpoints → MN=7 cm. Application: AM=MB, MN∥BC, AN=3x−2 and NC=x+6 → x=4 and AC=20. Challenge: on three parallel rails the first transversal's equal steps are 4 and 4. The other has first-to-third 18 cm. Each interval is 9 cm. Ask whether each must be 4 cm and require the reason. For transfer to a quadrilateral RSTU, let P,Q,V,W be consecutive side midpoints. Draw RT to prove that PQ and VW are equal and parallel; hence PQVW is a parallelogram. An alternative draws SU to establish the other equal-and-parallel pair. Accept either auxiliary diagonal. Review from source givens and compare measured positions and computed intersections independently.

## Original mixed chapter mock

Use shared question-first presentation with one source line, one position counter, closed Question Info and final submission before solutions. Select original, fully specified tasks across all six Notes sections. 

| Section | New prompt | Answer / justification |
|---|---|---|
| 5.1 | In cyclic order WXYZ name the side opposite WZ and both diagonals. | XY; WY and XZ. |
| 5.2 | Given parallelogram PQRS and its diagonals meeting at T, PT=6.5 cm and QS=18 cm. Find PR and QT. | 13 cm, 9 cm. |
| 5.3 | Is one pair of equal opposite sides sufficient? Construct a counterexample. | An isosceles trapezium with unequal bases and equal legs is a valid witness. |
| 5.4 | The diagonals of a rhombus are 10 and 24 cm. Find its perimeter. | Half-diagonals 5 and 12 form a right triangle; side 13, perimeter 52 cm. |
| 5.5 | In cyclic parallelogram KLMN, X on KL and Y on MN satisfy LX=NY. Prove KXYN need not be a parallelogram; prove KXMY is one when examining the appropriate opposite sides. | For KXMY, KX=MY by equal subtraction and KX∥MY. For KXYN, X,Y may lie at different offsets from K,N, so XY need not be parallel to KN. For example, with KL=8, LX=NY=2, KX=6 while NY=2, so this opposite pair of sides of KXYN has unequal lengths. |
| 5.6 | In triangle RST, U midway on RS, UV∥ST and V on RT. If RV=4.5 cm and ST=12 cm, find RT and UV. | Intercept theorem gives RT=9 cm; both midpoints give UV=6 cm. |

**Shared real-browser and classroom checks.** Use the shared lab shell, equal-scale SVG and mathematical typography; 中點定理 / midpoint theorem, 截線定理 / intercept theorem, 充分條件 / sufficient condition. Expose touch and keyboard tools for point movement, snap, auxiliary-line selection and reordering proof steps. Check legal and rejected constructions, language switches mid-proof, clean reset and independent submission under 390/768/1024/1440 px. Maths review solves from declared givens and independently checks actual geometry. UI review runs alternate routes without opening hints. Trial evidence is whether pupils can supply a counterexample after a missing condition and produce an alternative proof path after exchanging the auxiliary diagonal.

Coordinator accepted v1 on 2 December 2026. Checked parallelism via EBFD, the SAS correspondence, both distinct midpoint-theorem directions, the transversal counterexample and the 5.5 mock offsets.
