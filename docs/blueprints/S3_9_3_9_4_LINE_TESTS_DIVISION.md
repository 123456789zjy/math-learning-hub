# S3 9.3–9.4 · Establish a line relationship and divide a segment internally

Instructional designer handoff v1, 2 December 2026. ICY's *S3 Ch09 Coordinate Geometry of Straight Lines*, school PDF version 9 March 2026, examined in full with figures, 56 pp. The paired 9.1–9.2 handoff records source discrepancies. Pp.26–40 teach parallel and perpendicular lines through coordinates with missing parameters, proof of parallelograms, right triangles and locating an orthocentre. Pp.41–54 teach midpoint, reverse midpoint, bisecting diagonals, the internal section formula, reconstruction, trisection and axis intersections. Pp.55–56 summarise 9.1–9.4. The school scheme gives six periods each to 9.3 and 9.4, and separately lists coordinate proofs as 9.5; the integrated Notes provide the proof material in these actual sections. No independent fifth student-Notes section or figures are evidenced. Reuse shared Lab Page Shell, Classroom Mode, math typography and practice/review components.

## G393a · Constrain a second line; prove which sides stay parallel

Suggested route labs/s3/chapter-09/9.3-parallel-perpendicular/. Pp.26–32 connect slopes of nonvertical distinct lines in both directions, determine missing coordinates and prove quadrilaterals are parallelograms. Prior knowledge is directed slope, line through two points and sufficient properties of parallelograms. The everyday “same tilt” judgement must survive exact testing and address coincident lines separately.

| Field | Contract |
|---|---|
| Initial State | Draw L through A=(−3,0), B=(1,2) and a marked anchor C=(−2,−3) for a second line. Ask “Where could its second point D go if the two full lines must remain parallel?” Hide slopes, parallel arrows and any solved point. |
| Student Observation | A second point at twice the directed step from C gives the same direction. Translating the anchor along the first line's support can make lines coincide. |
| Direct Manipulation | Drag D freely or construct a directed step proportional to AB from C; move C with the parallel rule pinned, or release the rule and rotate its line. Permit both positive and negative direction multiples. In quadrilateral mode select the actual **opposite** edges, place parallel marks only after supplying a relation, then move one unlocked vertex to preserve one opposite pair and break the other. |
| Reveal State | Show signed rises/runs, individual exact slopes, an optionally named line relation, then a proof ledger for each required opposite pair. Triple point or coincident supports must change the relation/ledger immediately. |
| Mathematical Conclusion | Distinct nonvertical lines are parallel precisely when their slopes agree. Two distinct vertical lines are parallel too. Both pairs of opposite sides parallel establish a parallelogram for a proper quadrilateral in boundary order. |

**Cases.** L has slope 1/2. D=(2,−1) and D=(−6,−5) both work from C. Coalescing the whole second line with L produces “coincident,” distinct from parallel in this activity. Under endpoint collapse the two points specify no unique line. For the quadrilateral A=(−2,1), B=(2,3), C=(5,0), D=(1,−2), AB/CD have slope 1/2, BC/AD slope −1. Move D along the line through C parallel to AB to (3,−1): that pair persists but AD now has slope −2/5; the parallelogram conclusion expires. Use non-self-crossing, positive-area polygons for classification; collapsed/crossed shapes get a construction diagnosis. For finite slopes compare rational products in model space. For arbitrary lines an internal determinant can compare directions even when vertical. A proof citing one pair alone is incomplete. Giving the two independent pair justifications in either order is valid.

## G393b · Turn a direction through a right angle and locate an altitude

Pp.33–40 distinguish perpendicularity for nonvertical, nonzero slopes, apply the rule to unknown intercepts, prove right angles and find orthocentres. Prior knowledge includes the Ch6 altitude and the meaning of intersection.

| Field | Contract |
|---|---|
| Initial State | Show a non-axis-parallel line and a point P. Supply a movable right-angle square or a second direction handle at P; initially omit any automatic perpendicular line. “If the original directed step is (4,2), which step after a quarter turn fits this square?” |
| Student Observation | Negating a slope alone fails except in special cases; the horizontal and vertical step sizes also exchange roles. |
| Direct Manipulation | Rotate the step or place a second point through P. Accept quarter-turns (−2,4) and (2,−4) and their nonzero multiples; release the constraint to try the slope with sign only. In a triangle choose a vertex, then its opposite supporting line, through which the altitude must be constructed. Build any two valid altitudes and test their intersection with the third. Allow an exterior intersection and side extensions. |
| Reveal State | Show the two slopes, right-angle mark, product test when both slopes are finite/nonzero, the horizontal/vertical exception, or two altitude equations/coordinates. For an invalid attempt show which premise fails. |
| Mathematical Conclusion | A quarter-turn sends a slope p/q to −q/p when p,q≠0, so the product is −1. Horizontal and vertical lines are perpendicular without a finite slope product. Altitudes satisfy both opposite-side perpendicularity and vertex incidence. |

**Oracle.** For original slope 1/2, −2 works and −1/2 fails (product −1/4). With O=(0,0), U=(−3,6), V=(3,6), the altitude from O is x=0 as UV is horizontal. OU has slope −2, so the altitude through V has slope 1/2 and passes through (0,9/2). Alternatively use OV slope 2 and the altitude through U slope −1/2. Accept any two correctly anchored altitudes and equivalent forms of the intersection. Move V to (3,4): slope UV=−1/3, so the O-altitude is y=3x; the V-altitude has equation y=x/2+5/2; their intersection is (1,3). The former y-axis proof no longer applies. Nearly perpendicular pixels are not a proof. Check both slopes/direction vectors and point incidence separately. Do not present a zero product with an undefined factor.

**9.3 independent practice.** Foundation: a line of slope −3/2 passes through the origin. Through (1,5) construct a distinct parallel and a perpendicular. Accept any second point on each appropriate support (slopes −3/2, 2/3). Application: line through (−2,1),(4,4) is perpendicular to the one through (3,8),(k,2). Find k=6 from −6/(k−3)=−2; k=3 is vertical and fails. Challenge: coordinate vertices P=(0,0), Q=(3,1), R=(2,4), S=(−1,3). Prove it is a rectangle using slopes, then decide if it is a square. Opposite slopes 1/3 and −3, adjacent product −1; adjacent squared lengths both 10, so it is also a square. Award opposite-pair/angle evidence independent of length evidence. One picture or a single equal slope cannot earn the quadrilateral result. Hints first highlight the selected edges, then one direction, then a warranted conclusion. The teacher can observe which second pair or altitude the student chose before revealing its property.

## G394a · Reflect an endpoint in a midpoint; recover a missing corner

Suggested route labs/s3/chapter-09/9.4-point-of-division/. Pp.41–46 treat the special 1∶1 case, finding an endpoint and diagonals of a parallelogram/square. Prior knowledge includes directed differences and geometric midpoint. Ask which two vertices actually form a diagonal.

| Field | Contract |
|---|---|
| Initial State | Two draggable endpoints, A=(−4,1) and B=(6,5). Place a candidate M on AB. Both coordinates and geometric marks of M start hidden. |
| Student Observation | Predict how far M moves when a single endpoint moves by two grid units. Moving both endpoints together creates a different displacement. |
| Direct Manipulation | Slide the candidate on the segment and snap to equal sublengths, then change either endpoint. Choose the inverse brief: hold A and M fixed and place B by extending the same step beyond M. A quadrilateral brief hides its fourth corner; select one diagonal, obtain its midpoint, then reflect the opposite endpoint of the **other diagonal** through that midpoint. |
| Reveal State | One coordinate projection, equal-length marks, midpoint formula, or inverse relation B=2M−A. The diagonal view separately shows the first midpoint and second construction only after selection. |
| Mathematical Conclusion | Each midpoint coordinate is the arithmetic mean of the matching endpoint coordinates. A parallelogram's diagonals share their midpoint, so knowing three corners in stated cyclic order determines the fourth. |

**Oracle.** A=(−4,1), B=(6,5) give M=(1,3); changing B by (2,0) moves M by (1,0). Coincident endpoints still average to that point, although a positive-length subdivision is unavailable. For parallelogram A=(−3,1), B=(2,0), C=(4,5), D unknown in cyclic order, midpoint AC=(1/2,3), so D=2M−B=(−1,6). Check midpoint BD independently. If order is unspecified there can be three fourth corners; state cyclic order explicitly for single-answer items. Accept both exact halves and equivalent decimal coordinates.

## G394b · Slide an internal divider and recover its ratio

Pp.47–54 derive a ratio via similar right triangles, find coordinates or an endpoint, trisect and find an axis crossing. Use internal division. An external division formula or directed negative ratio is beyond the Notes.

| Field | Contract |
|---|---|
| Initial State | A=(−6,−2), B=(9,8), an unlabelled P constrained to AB and a visible brief AP∶PB=2∶3. Ask “Which end should P be nearer? Does 2/3 represent the fraction of the whole segment travelled?” |
| Student Observation | Five equal parts give AP two parts, not two thirds of the whole. Horizontal and vertical progress use the same fraction even when an increment is negative. |
| Direct Manipulation | Drag P along AB; count equal ticks or edit ordered ratio r∶s. Project P to the x and y step diagrams before showing coordinates. Reverse endpoints and decide whether to swap r and s to preserve the physical point. Change direction to a descending or vertical segment. For trisection place and label two ordered internal dividers; for axis crossing slide until the named coordinate is zero and derive the ratio from the directed coordinate changes. |
| Reveal State | Reveal component runs one at a time, similar-triangle ratios for oblique segments, fraction of whole t=r/(r+s), then P=A+t(B−A) and the equivalent component formulas (sA+rB)/(r+s). The x- and y-projections must be driven by the actual point. On an axis-aligned segment use the varying coordinate alone. |
| Mathematical Conclusion | Distances AP and PB are positive for an internal divider, and are proportional to r and s. The weights on the endpoint coordinates are opposite the endpoint labels. Reversing names keeps the point fixed only when the ordered ratio is reversed as well (including equal parts). |

**Oracle and domain.** For the opening 2∶3, t=2/5 and P=(0,2), the y-axis crossing. Keeping r∶s but swapping endpoints gives (3,4); swapping the ratio too returns (0,2). Equivalent 4∶6 gives the same P. From A=(2,7) to B=(2,−8), the 1∶2 and 2∶1 points are (2,2),(2,−3); no division by horizontal run. Endpoints t=0 or 1 may appear as geometric limits with zero-length part, labelled outside strict internal division. Reject nonpositive or nonfinite ratios for internal tasks; the input 0∶0 has no fraction. A=B gives no positive division ratio. A segment on a named axis has infinitely many intersections; a segment parallel away from it has none; one intersecting at an endpoint does not have a strict internal crossing there. Do not claim similarity of two nondegenerate projection triangles for vertical/horizontal segments. Any domain restriction appears before marking.

**9.4 independent practice.** Foundation: A=(−7,4), B=(3,−2). Midpoint (−2,1). Then recover B from A and M with both components checked. Application: A=(−3,2), P=(1,5), AP∶PB=2∶3. The whole step is 5/2 times AP, so B=(7,19/2). Reject the specific swapped weighting with an endpoint-proximity hint; accept another valid setup. Challenge: segment from A=(−5,−6) to B=(7,3) crosses the x-axis at P. AP∶PB=6∶3=2∶1, t=2/3, P=(3,0). Explain why the y-coordinates determine the ratio and use it for x. A second independent transfer asks for both trisection points in order when endpoints are reversed, accepting keyed coordinates rather than whichever answer was submitted first. Require fresh values and uncopied givens on reattempt.

## Original S3 Ch9 mock

Use one question at a time in shared Chapter Mock Test, compact original source line, closed question info, correct mathematical typography and teacher-controlled solutions. Eight original assessment records with independent answers follow.

| Visible task | Independent key and evidence |
|---|---|
| 1. A=(−4,3), B=(2,−5). Give one axis-aligned auxiliary corner and the distance. | (−4,−5) or (2,3); AB=10 units. |
| 2. A=(1,1), B=(4,5), C=(12,−1). Is the angle at B right? Find area. | AB²=25, BC²=100, AC²=125, so yes; area 25 square units. Accept vectors only if the student already knows them; expected school solution uses squared distances. |
| 3. P=(−2,5), Q=(2,−3). Is R=(3,−5) collinear? Give both axis intercepts of PQ. | m=−2 throughout, yes; y-intercept 1, x-intercept 1/2. |
| 4. Construct a line through (3,1) perpendicular to a line of slope 3/4. Give its y-intercept. | m=−4/3; y-intercept 5. Accept any valid second construction point. |
| 5. Three successive vertices of parallelogram ABCD are (0,0),(4,2),(3,4). Use diagonal bisection to find D and test adjacent perpendicularity. | Midpoint AC=(3/2,2); D=(−1,2). AB slope 1/2, BC slope −2; perpendicular. |
| 6. Segment from A=(−8,4) to B=(7,−6) meets the x-axis at P. Find AP∶PB and P. | 4∶6=2∶3; fraction 2/5, P=(−2,0). |
| 7. Find both trisection points in order from A=(8,−1) to B=(−4,8). | Step per third (−4,3); first (4,2), second (0,5). |
| 8. Compare lines x=−2 and y=4. Describe their relation and explain how you know even though a slope product cannot be formed. | Perpendicular, intersect at (−2,4), one vertical and the other horizontal. Accept a valid geometrical or coordinate argument. |

**Engineering and independent QA.** Shared controls must have Traditional Chinese, English and dual labels for 平行/parallel, 重合/coincident, 垂直/perpendicular, 中點/midpoint, 內分點/internal point of division and 截點公式/section formula. Preserve the precise point, selected edges, ratio order, disclosed reasoning and current response across language switches. Expose exact entry and named keyboard point, step and turn controls beside model drags. Reset returns minimal original givens; new question clears only question work. Use equal physical scales on axes, scalable labels, visible focus, hit targets and legible negative coordinates and stacked fractions at 390/768/1024/1440 px.

A–D/F: independently test each feature's two legal constructions/contrasting cases, one typical rejection, and an unhinted transfer. E: compute rational slopes, direction determinant/dot product, squared distances, common diagonal midpoint and section ratios **independently** of rendering; validate ≥1000 seeds for each new generator. Reject near-zero numeric equality masquerading as exact perpendicularity. Make positive-length, vertex order, distinct-support and proper-polygon assumptions explicit when they matter. G/H: prove the right-angle marker is withdrawn on release, coincident lines labelled correctly, axis edge cases stay stable, and inverse coordinate entries and touch points survive language change. Record candidate version, seed and reproduction separately from observed classroom explanations.

Coordinator accepted v1 on 2 December 2026 after checking the diagonal midpoint reconstruction, axis-coincident/undefined slopes, positive internal ratios and both trisection points.
