# Road Geometry Lab Pro 1.2 — Geometry Model Audit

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

### Saddle assembly, revised in 1.2

Define `u=(-cos(STA),sin(STA))`, `v=(SaddleOffset-PostSetback,SitDrop)` and positive axial length `q` from the BB to clamp height. Then:

- Shaft axis point: `q*u`.
- Clamp: `q*u + (-PostSetback,0)`.
- Sit point: `q*u + v`.
- Saddle height: `H=norm(q*u+v)`.
- Derived setback: `-SitX`; axial exposure to clamp height: `q-SeatTubeLength`.

When the user edits H, solve `q=-dot(u,v)+sqrt(dot(u,v)^2+H^2-dot(v,v))`. Reject a non-positive discriminant or axial solution. This retains the complete mounting offset and moves the assembly along the shaft axis.

When the user slides the saddle, changes clamp setback/stack, or changes STA, retain the existing q and recompute H from the new assembly. Horizontal saddle sliding thus preserves vertical height and clamp location, while H and setback change. It no longer asks for both H and independently fixed BB-relative setback during each mechanical adjustment.

The fore/aft input is the horizontal reference-point offset from clamp centre, positive forward. Zero means the reference point lies directly above the clamp, not that the rails are centred. The shell passes through the reference point; solid schematic rails connect shell rear/front to the horizontal clamping segment. Clamp points outside that segment are flagged as outside the schematic, without asserting a universal physical rail limit.

Crank length is in a separate drivetrain workspace. Editing it preserves the saddle and updates the six-oclock pedal distance `hypot(SitX,SitY+CrankLength)`.

Legacy bikes without `saddleModel:2` are converted by `SaddleOffset=-oldSetback+(sqrt(H^2-oldSetback^2)-SitDrop)/tan(STA)+PostSetback`, preserving both sit and clamp coordinates. New projects export schema version 2. Old local storage and garage records migrate through the same path.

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

Regression suite: `node --test tests/saddle-geometry.test.cjs`. Thirteen checks cover a separately constructed 3-4-5 triangle, mechanical adjustment invariants, migration, invalid changes, continuous rail/clamp drawing, crank separation, solver preservation and 243 parameter combinations.

## 5. Revision findings

The 1.1.1 coordinate model kept measured contact coordinates independent of assembly changes. This was unsuitable as a mechanical adjustment interface and its dashed guides left the saddle visually disconnected. Version 1.2 replaces that interaction model with assembly-driven positioning and continuous schematic rails. Existing saved contact positions are migrated rather than reset. Earlier saddle audit conclusions are superseded by section 3 above.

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
