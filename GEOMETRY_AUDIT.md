# Road Geometry Lab Pro 1.1.1 — Geometry Model Audit

**Audit date:** 2026-11-28  
**Repository:** `Echoism-645/road-geometry-lab`  
**Scope:** Static review of the geometry equations, cockpit coordinates, matching solver, report labels, and trail illustration. This is a mathematical/code audit, not a physical bike-fit validation or a cross-browser QA run.

## 1. Coordinate convention

- Origin: bottom-bracket (BB) centre.
- Positive X: forward.
- Positive Y: upward.
- The front and rear axle centreline is at `Y = BB Drop` relative to the BB.
- Head angle (HA) and seat angle (STA) are measured above the horizontal.
- The `ForkOffset` input is treated as the perpendicular distance from the steering axis to the front axle (the convention used by the equations below). Confirm the measurement convention in the source geometry table before entering a value.

## 2. Frame and steering equations

Let `Reach`, `Stack`, `HA`, `BB Drop`, `CS`, `ForkOffset`, and `WheelRadius` be the entered frame and wheel values.

Rear-centre horizontal distance:

`RearCentre = sqrt(CS^2 - BB_Drop^2)`

Front-centre horizontal distance:

`FrontCentreX = Reach + (Stack - BB_Drop) / tan(HA) + ForkOffset / sin(HA)`

Horizontal wheelbase:

`Wheelbase = FrontCentreX + RearCentre`

The app reports **horizontal** front-centre distance. If a source reports the straight-line BB-to-front-axle distance, convert it with:

`FrontCentreDiagonal = sqrt(FrontCentreX^2 + BB_Drop^2)`

Ground trail:

`GroundTrail = (WheelRadius * cos(HA) - ForkOffset) / sin(HA)`

Mechanical (normal) trail:

`MechanicalTrail = WheelRadius * cos(HA) - ForkOffset`

Therefore:

`MechanicalTrail = GroundTrail * sin(HA)`

Bottom-bracket height above the ground under the equal-wheel-radius assumption:

`BB_Height = WheelRadius - BB_Drop`

These equations are consistent with the model's stated assumptions: level ground, equal front/rear effective wheel radii, and axle centres at the same height.

## 3. Cockpit coordinate model

The centre of the stem clamp is modelled by moving from the head-tube top along the steering axis by:

`H = TopCover + Spacer + StemClampHeight / 2`

The stem direction above horizontal is:

`StemDirection = 90 degrees - HA + StemAngle`

where `StemAngle` is measured relative to a line perpendicular to the steerer axis. The bar centre is the stem-clamp centre plus the stem centre-to-centre length along that direction.

Handlebar local points are rotated around the bar centre by the entered bar tilt. Hood and drop points are then formed from the user-entered local offsets. This is a static coordinate model; the accuracy of the contact points depends on measuring those offsets from the actual handlebar and controls.

The rider contact (sit) point is modelled as:

`SitX = -Setback`

`SitY = sqrt(SaddleHeight^2 - Setback^2)`

SaddleHeight is the straight-line BB-to-contact-point distance, and Setback is the signed horizontal rearward distance to **the same fixed point marked on the saddle**. Positive setback is rearward; negative setback is forward. A saddle-nose setback or a height measured along the seat-tube axis is not interchangeable with these measurements. At fixed straight-line height, changing setback changes vertical height. These inputs reconstruct measured coordinates; they do not simulate a single isolated mechanical adjustment.

The frame seat tube and straight seatpost shaft share the STA axis through the BB. The clamp can be offset horizontally from this axis:

`ClampY = SitY - SitDrop`

`AxisAtClampY = ClampY`

`AxisAtClampX = -ClampY / tan(STA)`

`ClampX = AxisAtClampX - PostSetback`

`SeatpostAxialExposure = ClampY / sin(STA) - SeatTubeLength`

`SitToClampX = SitX - ClampX` (positive means the sit point is forward of the clamp)

`SitToClampY = SitDrop`

`SitDrop` is a vertical distance to clamp centre, defaulting to 40 mm. `PostSetback` is a horizontal offset, defaulting to 0 mm, positive rearward and negative forward. These are explicitly defined modelling inputs, to be measured on the actual assembly. Manufacturer offset conventions must be checked before entering a nominal specification.

The shaft runs from the seat-tube top to `AxisAtClamp`, followed by a separate horizontal schematic head offset to the clamp. Axial exposure is the projection to **clamp height**, not the exposed bare shaft length or the seatpost insertion depth. A non-positive result warns of an incompatible schematic assembly; a negative shaft projection is dashed rather than depicted as a normally installed seatpost.

The saddle outline now passes exactly through the contact point. The orthogonal dashed guide from clamp to sit point shows only coordinate differences and is explicitly not a saddle rail or a shell structure. No universal rail-adjustment limit is inferred from the horizontal difference: the actual rail geometry, clamp dimensions and saddle reference point location are unknown.

Changing STA, PostSetback or SitDrop preserves measured rider-contact coordinates and changes the required clamp-to-sit-point offset. It does not imply that the same saddle remains in the same clamping position. The model assumes a straight seat-tube axis through the BB: an effective STA for a curved or offset tube alone cannot reconstruct the actual post axis.

The lowest pedal axle is at `(0, -CrankLength)`. Its distance to the sit point is `hypot(SitX, SitY + CrankLength)`, not simply `SaddleHeight + CrankLength`. The latter is the maximum distance over the crank circle, at a different crank orientation unless the sit point is directly over the BB. Shoes, cleats and ankle position are not modelled.

Matching still aligns grip coordinates relative to the BB without moving either saddle. A warning now identifies different A/B contact points, because a matched grip alone then does not reproduce saddle-to-grip reach and drop.

## 4. Independent numerical cross-check

A published geometry example for a Specialized Tarmac SL9 size 58 lists Reach 402.0 mm, Stack 590.7 mm, HA 73.5 degrees, BB Drop 72 mm, fork offset 44 mm, and a 341 mm front-wheel radius.

Applying the app's equations gives:

| Quantity | App equation result | Reference value |
|---|---:|---:|
| Front-centre horizontal | 601.536 mm | 601.5 mm |
| Front-centre diagonal | 605.829 mm | 605.9 mm |
| Ground trail | 55.119 mm | 55.1 mm |
| Mechanical trail | 52.849 mm | 52.85 mm |

The differences are consistent with rounding in the published geometry values. The app's Stack-referenced equation is consistent with the equivalent manufacturer-style formulation when Stack is expressed using head-tube length, fork axle-to-crown and the vertical component of perpendicular fork offset.

A solver identity check was also performed: when A and B contain identical geometry, the fixed-angle solver returns the original stem length and spacer stack for the bar-centre, hood, and drop targets. With the app's default A geometry, the result is 110 mm stem and 20 mm spacer for all three targets.

Reproducible saddle regression checks are in `tests/saddle-geometry.test.cjs`; run with `node --test tests/saddle-geometry.test.cjs` (no external dependencies). They exercise 1,620 supported boundary combinations as well as independent polar-coordinate reconstruction, shaft-axis collinearity, forward/rearward clamp offsets, unchanged contact points when hardware parameters change, legacy project and garage migration, new-project round trips, invalid coordinates, SVG endpoint consistency, negative exposure warnings and cockpit matching.

For default A (SaddleHeight 745 mm, Setback 205 mm, SitDrop 40 mm, STA 73.5°, SeatTubeLength 490 mm, PostSetback 0 mm), the sit point is (−205.000, 716.240) mm, the axis and clamp points are (−200.311, 676.240) mm and axial exposure to clamp height is 215.284 mm. With PostSetback 25 mm the clamp moves to (−225.311, 676.240) mm, while the shaft axis and sit point stay unchanged. The required clamp-to-sit-point X difference becomes +20.311 mm. These numerical results validate the stated coordinate model, not the physical adjustment range of a particular assembly.

## 5. Findings and changes

- **Core frame equations:** Front-centre, wheelbase and trail equations passed the independent numerical cross-check above.
- **Trail illustration:** Reviewed the fork-offset construction; no change to the trail equation was needed. The trail illustration remains a schematic and should not be treated as a dimensioned fork-offset drawing.
- **Seat-tube warning:** Removed a warning that directly compared seat-tube length along the seat-tube axis with BB-to-saddle straight-line distance. Those are different measurement directions, so that comparison was not a valid general warning criterion.
- **Model documentation:** Clarified the fork-offset convention, the distinction between horizontal and diagonal front centre, and ground trail versus mechanical trail.
- **Seatpost axis, head and saddle:** The shaft axis, horizontally offset clamp and measured sit point are distinct. The saddle outline passes through the sit point; dashed coordinate guides are no longer presented as a physical rail. Positive and negative setback inputs have explicit direction labels.
- **Seatpost exposure:** Labelled as axial projection to clamp height, excluding unknown head shape and insertion depth. The seat-tube length input belongs to the frame workspace and is reported there. Non-positive exposure warns; negative exposure is shown dashed. Drawing bounds include the seat-tube top, including inconsistent low-saddle configurations. Removed the unsupported universal 80 mm clamp-to-contact threshold.
- **Data compatibility and PWA:** Legacy projects and garage entries default missing sitDrop/postSetback to 40/0 mm without changing their existing contact coordinates. PWA cache updated for 1.1.1.

## 6. Known limits

- The model assumes equal effective front and rear wheel radii and a level surface.
- It does not solve frame pitch changes caused by different front/rear wheel radii or a different fork axle-to-crown length.
- Manufacturer geometry tables may use different reference points or fork-offset conventions; verify definitions before comparing numbers.
- Handlebar reach/drop and hood/drop-grip offsets must be measured consistently on the actual parts.
- The model is static geometry, not dynamic rider biomechanics, steering-dynamics simulation, or a mechanical safety certification.
- The numerical cross-check does not replace physical measurement of a real bicycle or browser/device acceptance testing.

## 7. References

- RideDNA, [Bicycle Geometry Formulas](https://ridedna.ai/glossary/formulas)
- RideDNA, [Front Center](https://ridedna.ai/glossary/front-center)
- RideDNA, [Mechanical Trail](https://ridedna.ai/glossary/mechanical-trail)
- MIT OpenCourseWare, [Physics of Cycling — Bicycle Frame Geometry: Trail and Caster](https://ocw.mit.edu/courses/es-010-chemistry-of-sports-spring-2013/359e8791459643970a1c4bdbd563f465_MITES_010S13_lec6.pdf)

Additional measurement references:

- Park Tool, [Road Positioning Chart](https://www.parktool.com/en-us/blog/repair-help/road-positioning-chart), stresses consistent measurement methods and named references. Its along-seat-tube height and saddle-nose setback are different from this app's fixed-contact-point inputs and must not be mixed.
- Ritchey, [WCS 1-Bolt Seatpost](https://ritcheylogic.com/bike/seatposts/wcs-1-bolt-seatpost), documents a clamp offset as a distinct seatpost property. This app explicitly uses horizontal offset; the physical part's measurement convention must be confirmed.
