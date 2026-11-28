# Road Geometry Lab Pro 1.1 — Geometry Model Audit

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

SaddleHeight is the straight-line distance from BB to the actual sit point; Setback is the horizontal rearward distance from BB to that same point. Do not substitute saddle-nose setback unless the nose is explicitly the selected contact point.

The frame seat tube runs from the BB along the STA axis to the seat-tube top. The seatpost continues from that top along the same axis. The saddle clamp installation point is placed on the seatpost axis, vertically below the sit point by the user-entered `SitDrop`:

`ClampY = SitY - SitDrop`

`ClampX = -ClampY / tan(STA)`

`SeatpostExtension = ClampY / sin(STA) - SeatTubeLength`

`SitToClampX = SitX - ClampX`

`SitToClampY = SitY - ClampY = SitDrop`

The solid seatpost segment runs from the seat-tube top to the clamp point. The clamp-to-sit-point connection is shown separately as a thin dashed line representing a simplified clamp / rail / saddle-shell connection. `SitDrop` is a vertical height difference, not a distance measured along the seatpost axis. This simplified connection is not a measured model of a specific seatpost head, saddle rail, or saddle shell.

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

A clamp-axis invariant check was run for four representative configurations. The BB-to-seat-tube-top vector and seat-tube-top-to-clamp vector remained collinear within a `1.5e-11 mm^2` cross-product tolerance. For the default A values (SaddleHeight 745 mm, Setback 205 mm, SitDrop 40 mm, STA 73.5°, SeatTubeLength 490 mm), the sit point is (−205.000, 716.240) mm and the clamp point is (−200.311, 676.240) mm. The sit-to-clamp offset is (−4.689, 40.000) mm, and modelled exposed seatpost length is 215.284 mm. The vertical separation equals the entered SitDrop, while the clamp remains on the STA axis.

## 5. Findings and changes

- **Core frame equations:** Front-centre, wheelbase and trail equations passed the independent numerical cross-check above.
- **Trail illustration:** Reviewed the fork-offset construction; no change to the trail equation was needed. The trail illustration remains a schematic and should not be treated as a dimensioned fork-offset drawing.
- **Seat-tube warning:** Removed a warning that directly compared seat-tube length along the seat-tube axis with BB-to-saddle straight-line distance. Those are different measurement directions, so that comparison was not a valid general warning criterion.
- **Model documentation:** Clarified the fork-offset convention, the distinction between horizontal and diagonal front centre, and ground trail versus mechanical trail.
- **Seatpost axis and saddle clamp:** The seatpost now terminates at a distinct clamp installation point on the STA axis, vertically below the actual sit point by the configurable SitDrop. The clamp-to-sit-point connection is a separate dashed schematic; seatpost extension is measured to the clamp point, not to the sit point.
- **Seatpost extension:** Added a derived exposed-seatpost-length readout and a warning when the simplified model produces a non-positive exposed length. This is a geometry consistency warning, not a manufacturer minimum-insertion check.
- **PWA cache:** Bumped the cache name so clients can install the audited maintenance patch.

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
