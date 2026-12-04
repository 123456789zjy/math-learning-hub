# S3 5.1–5.2 · Recognise a quadrilateral and investigate a parallelogram

Instructional designer v1, 2 December 2026, base `274f1f5`. Read the complete ICY school S3 *Chapter 05, Quadrilaterals*, 63-page PDF revised 21 November 2025, including all proof figures and the class summary pp.61–63. No figures required here were missing. Private source and renders are in `.school-bank/s3-year/`. The 2026–27 school scheme allocates one period to 5.1 and four to 5.2, then 5.3 (non-foundation) and 5.4. Notes include further sections 5.5 and 5.6, without separately specified periods. Prerequisites: quadrilateral angles, alternate/interior angles, and triangle congruence with matched vertices.

## Q351 · Which relationships survive a change of shape? (5.1)

Route `labs/s3/chapter-05/5.1-quadrilateral-basics/`. P.3 differentiates adjacent/opposite sides and angles, vertices and diagonals; p.4 defines five special quadrilaterals. The school defines a trapezium using **exactly one pair** of opposite parallel sides. A square satisfies both rhombus and rectangle definitions.

| Field | Contract |
|---|---|
| Initial State | A tilted, original convex quadrilateral ABCD, named in boundary order, four selectable sides and vertices. Hide diagonals, family names and measurements. |
| Student Observation | “If I move D, can AB and CD become adjacent? What would have to change to make them parallel?” |
| Direct Manipulation | Select two edges to test adjacency/opposition or two vertices to build a diagonal. Select two adjacent vertices to expose why their join is a side. Drag a vertex, or change one side along its support in a construction preserving one parallel pair. Allow any valid pair and reverse orders. Add a simple exact snap for the second parallel pair so users can construct a parallelogram deliberately. |
| Reveal State | One disclosure shows shared endpoints or the selected non-edge. Another marks only the parallel/equal/perpendicular conditions currently inspected; a separate classification shows *every* family satisfied under the school's definitions. During dragging snap is explicit, never inferred from rounded angle labels. |
| Mathematical Conclusion | Adjacency depends on the boundary connections; special names depend on geometric conditions. The number of parallel pairs separates the school's trapezium and parallelogram. Orientation does not change the definition. |

For an exact family use A=(0,0), B=(6,0), D=(1,3), C=(1+t,3), t>0. At t=4 only AB ∥ CD. At t=6 D→C equals A→B, giving two parallel pairs. Change D's offset to zero at t=6 to make a rectangle, then set height=6 for a square. A near-match t=5.9 remains a trapezium despite pixel similarity. Preserve simple convex cyclic boundary order, positive side length, nonzero area, no crossed sides or coincident points. Show feedback while holding the last legal shape on invalid free drags; keyboard nudge and exact case controls give equivalent access.

**Independent tasks.** Foundation: on a rotated P,Q,R,S in boundary order identify both diagonals PR and QS (all equivalent endpoint orders). Application: pick every applicable name when all four sides equal and all angles right (square, rhombus, rectangle, parallelogram and quadrilateral, if all are in the choices). Challenge: construct an exclusive trapezium under a rotation and select its only parallel pair; a parallelogram attempt needs precise feedback. Verify with edge-vector cross products, independent adjacency by endpoints, and real browser snapping. Trial: ask which properties survived a drag that destroyed one parallel pair.

## Q352 · Draw a diagonal to explain a parallelogram property (5.2)

Route `labs/s3/chapter-05/5.2-parallelogram-properties/`. Pp.5–7 establish opposite sides equal, opposite angles equal and diagonals bisect each other, explicitly distinguishing given condition from conclusion. Pp.8–11 use these relationships with angle/length problems and linked figures.

| Field | Contract |
|---|---|
| Initial State | Given parallelogram ABCD with two pairs of parallel arrows, no diagonals or derived equalities. Ask whether both diagonals must have the same length. |
| Student Observation | “What can you prove from the arrows? Could a stretched parallelogram have unequal diagonals that still cut each other in half?” |
| Direct Manipulation | Drag B or D while the fourth vertex C=B+D−A remains constrained. Draw either AC or BD, choose corresponding triangle vertices and assemble reasons. Draw the other diagonal to introduce the actual intersection O. Let students select pairs of halves to test. Distinguish moving a shape parameter from rotating the presentation. |
| Reveal State | Show one relationship at a time: a matching angle pair from parallels, a congruence correspondence, an opposite-side/angle conclusion, or same-diagonal half marks. Measurements and final justification are separately reversible; do not label all four halves with the same mark by default. |
| Mathematical Conclusion | A diagonal gives two congruent triangles by alternate angles and its shared side (ASA). Thus opposite sides and angles are equal. With both diagonals present, opposite small triangles at O are congruent from opposite side equality and parallel-line angle pairs; opposite half-segments on the *same* diagonal agree. |

At A=(0,0), B=(6,0), D=(2,4), C=(8,4), AC=4√5, BD=4√2; O=(4,2). Both pairs of halves match independently. Shear to D=(0,4), C=(6,4): rectangular diagonals now also agree. Return to the oblique case to refute a universal diagonal-equality claim. Constrain vector lengths and nonzero determinant. Accept the proof cut AC (△ABC ≅ △CDA) or BD (△ABD ≅ △CDB). For opposite angles a second legitimate route uses adjacent interior angles summing to 180° along two different pairs of parallels. Allow commuted order of independent facts and equivalent reversed angle names; reject reasoning that assumes the target equality as its first premise. Numerical measurements support conjectures, not the proof.

**Independent tasks.** Foundation: ∠A=67° → ∠C=67°, ∠B=113°. Application: diagonals intersect at O; AO=7.5 and BO=4 → OC=7.5, BD=8; no equality of AO and BO. Challenge: certify opposite-side equality by choosing either auxiliary diagonal and submitting two justified angle equalities plus the common side and matching congruence. Validate premises, triangle correspondence and conclusion separately. After submission show the first unsupported step and a targeted hint. Use original diagrams for each task.

**Shared QA.** Use the project shell, equal-scale SVG, neutral givens and distinct marks, with 兩對對邊 / two pairs of opposite sides, 鄰角 / adjacent angles and 對角線互相平分 / diagonals bisect each other. Test selected relationships after shear/rotation, wrong attempts, near-snap, invalid geometry, clean reset, undo/redo and preserved bilingual practice. Check 390/768/1024/1440 px and touch/keyboard targeting. Independent maths review recomputes all relations from the drawn world geometry; pedagogical review asks a learner to distinguish a fact that is given, observed or proved.

Coordinator accepted v1 on 2 December 2026. Checked the exclusive trapezium convention, exact snap, both diagonal correspondences and the unequal diagonal lengths from the given coordinates.
