# S6 Chapter 30 · Linear programming

Source: school S6 scheme matched to HKEP × Canotta Maths Beyond 6, Ch30, printed pp.1–57. The applications on pp.42–44 explicitly require nonnegative integers for count contexts. Use original coordinates and contexts. Prerequisites are linear equations, inequalities and simultaneous equations.

## 30.1 · One constraint, pp.1–7

Start with a line and draggable test point. Predict which side satisfies ax+by≤c. Move the point, then reveal its signed residual and accepted half-plane. Give a second control dragging the boundary parallel to itself. Support a=0 and b=0 without dividing by them. Open/closed boundary styles must match strictness. The line 2x+y=4 contains (1,2); that point satisfies ≤ but not <. Ask students to place examples and a counterexample, identify boundary treatment and explain when the origin cannot identify a side (it lies on the boundary). Compare exact substitution with drawn half-planes.

## 30.2 · Intersecting constraints, pp.8–24

Overlay one constraint at a time. Learners drag vertex/point candidates and inspect each constraint's truth independently before revealing the common intersection. Render unbounded rays with arrows and clipped edges separately from true boundaries; parallel, redundant and contradictory constraints must work. Offer integer-point view separately. For x≥0,y≥0,x+y≤4, (2,2) belongs, (3,2) does not. Adding x+y>4 makes the feasible set empty. Identical boundary lines with opposite weak directions can leave a line. Practice design a feasible point and identify an active constraint; independent signed-distance membership tests determine acceptance.

## 30.3 · Objective sweep, pp.25–41

Start with a feasible region and unlabelled objective line; slide its intercept with fixed normal (p,q) to find last contact. Track all ties including entire edges. Reveal objective values only after prediction. Changing the objective direction can move the optimum while preserving the region. On x≥0,y≥0,x+y≤4, x+y is maximised all along the diagonal; 2x+y has unique maximum 8 at (4,0). Distinguish unbounded region from unbounded objective. For strict feasible boundaries, do not award an unattained supremum as a maximum. Restrict interactive finite optimization to closed polygons unless handling other statuses explicitly. Compare vertex enumeration and edge checks with a direct level-line test.

## 30.4 · Applications and integer decisions, pp.42–57

Use original production batches with two resource ledgers. Drag counts to a feasible lattice point, show actual resource use and current profit, reveal optimal choices on demand. Vary a single resource or profit coefficient and ask what changes. For nonnegative integers x,y with 2x+3y≤7, profit 3x+4y is maximised at (2,1), giving 10; continuous optimum (3.5,0) is infeasible for counts and rounding to (4,0) violates capacity. For small bounded tasks enumerate all lattice solutions independently; for multiple optima accept every one. Practice deriving a constraint from units, detecting a rounded invalid answer, and finding a changed optimum when inputs move.

Maintain three-language state, pointer/keyboard movement, independent answer reveal and clean reset. Assess graph/number consistency on shared axes and do not publish publisher material.

Coordinator approved the local four-section build. Limit continuous optimization to a bounded closed feasible region, distinguish ties and exclude invalid rounded integer plans.
