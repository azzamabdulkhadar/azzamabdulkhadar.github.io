# Glass Shatter Page Transition --- React Implementation Guide

## 1. Goal

Replace ordinary vertical scrolling between portfolio sections with a
full-screen **glass-shatter page transition**.

When a visitor navigates from one page to another:

1.  Capture the currently visible page.
2.  Divide the captured image into irregular triangular fragments.
3.  Render those fragments as an overlay above the new page.
4.  Animate the fragments outward with rotation, depth, and fading.
5.  Reveal the new page underneath.
6.  Remove the overlay and enable navigation again.

This is a **page transition**, not a scroll animation. The portfolio
should behave like a sequence of full-screen pages.

------------------------------------------------------------------------

## 2. Recommended stack

  Package / technology      Purpose
  ------------------------- ---------------------------------------------------
  React                     UI and page state
  React Router (optional)   URL-based navigation and browser history
  GSAP                      Timeline, stagger, rotation, movement, and easing
  html-to-image             Capture the current page as an image
  Delaunator                Generate triangular fragments from points
  CSS 3D transforms         Perspective and depth

Install the core dependencies:

``` bash
npm install gsap html-to-image delaunator
```

If the portfolio already uses React Router, keep it. Otherwise, the
first version can use React state for page navigation.

### Why not start with Three.js?

Three.js can produce more advanced 3D glass physics, but it adds
complexity. Start with DOM-based triangular fragments, GSAP, and CSS 3D
transforms. Consider Three.js only if the desired result requires
physically realistic glass, complex lighting, or camera movement.

------------------------------------------------------------------------

## 3. Suggested project structure

Adapt this structure to the existing project rather than moving files
unnecessarily.

``` text
src/
├── components/
│   ├── navigation/
│   │   └── Navigation.jsx
│   └── transitions/
│       ├── ShatterTransition.jsx
│       ├── GlassFragments.jsx
│       └── shatterUtils.js
├── hooks/
│   └── usePageTransition.js
├── pages/
│   ├── Home.jsx
│   ├── About.jsx
│   ├── Skills.jsx
│   ├── Experience.jsx
│   ├── Projects.jsx
│   └── Contact.jsx
├── styles/
│   └── shatter-transition.css
└── App.jsx
```

------------------------------------------------------------------------

## 4. Decide the navigation model

Choose one of these approaches.

### Option A --- React state

Best for a small portfolio where each page is a component and URLs do
not need to change.

-   Keep the active page in state.
-   On navigation, capture the old page.
-   Change the active page underneath the overlay.
-   Animate the captured fragments away.

### Option B --- React Router

Best when every portfolio page needs its own URL and browser history
support.

-   Use routes such as `/`, `/about`, `/projects`, and `/contact`.
-   Intercept internal navigation.
-   Run the transition before committing the new route.
-   Ensure browser back/forward navigation uses the same transition
    where practical.

Do not mix two competing sources of truth for the current route. If
React Router controls the URL, let it remain the route authority.

------------------------------------------------------------------------

## 5. Implementation procedure

### Step 1 --- Create a page capture target

Wrap the content that should be captured in a container and attach a
ref.

``` jsx
import { useRef } from "react";

function App() {
  const pageRef = useRef(null);

  return (
    <main ref={pageRef} className="portfolio-page">
      {/* Render the active portfolio page here */}
    </main>
  );
}
```

Capture only the visible viewport for this effect. Avoid capturing a
very long document.

### Step 2 --- Capture the current page

Use `html-to-image` before changing the active page.

``` jsx
import { toPng } from "html-to-image";

async function capturePage(element) {
  if (!element) {
    throw new Error("Page element is not available.");
  }

  return toPng(element, {
    pixelRatio: 1,
    cacheBust: true,
  });
}
```

Important:

-   Capture the old page before updating the active page.
-   Images and fonts should be loaded before capture where possible.
-   Cross-origin images may fail unless their servers permit CORS.
-   Avoid capturing video, cross-origin embeds, or unsupported CSS
    effects without testing.
-   `pixelRatio: 1` is a reasonable starting point. Increase it only if
    quality needs it and performance allows.

### Step 3 --- Generate triangular fragments

Use Delaunator to triangulate a set of points across the viewport.

`shatterUtils.js`

``` javascript
import Delaunator from "delaunator";

export function generateFragments(width, height, count = 100) {
  const points = [];
  const divisions = 8;

  // Points along the top and bottom edges.
  for (let i = 0; i <= divisions; i++) {
    const x = (i / divisions) * width;
    points.push([x, 0]);
    points.push([x, height]);
  }

  // Points along the left and right edges.
  for (let i = 0; i <= divisions; i++) {
    const y = (i / divisions) * height;
    points.push([0, y]);
    points.push([width, y]);
  }

  // Random points inside the viewport.
  for (let i = 0; i < count; i++) {
    points.push([
      Math.random() * width,
      Math.random() * height,
    ]);
  }

  const delaunay = Delaunator.from(points);
  const fragments = [];

  for (let i = 0; i < delaunay.triangles.length; i += 3) {
    fragments.push([
      points[delaunay.triangles[i]],
      points[delaunay.triangles[i + 1]],
      points[delaunay.triangles[i + 2]],
    ]);
  }

  return fragments;
}
```

This produces a basic triangular tessellation. For a more natural
fracture pattern, use a controlled distribution of points: denser near
the initial impact point and less dense toward the edges. Avoid
excessively tiny triangles because they increase rendering and animation
cost.

### Step 4 --- Render the fragments

Each triangle needs to display the corresponding part of the captured
screenshot.

A practical production implementation should:

1.  Calculate each triangle's bounding box.
2.  Create a fragment element sized to that bounding box.
3.  Set its background image to the captured screenshot.
4.  Set the background position and size so the correct screenshot
    region appears.
5.  Apply a polygon clip path in the fragment's local coordinates.
6.  Store the triangle centroid as its transform origin.

The earlier starter approach that applies `clip-path` to a full-screen
element for every triangle is useful as a concept, but it is not an
efficient final implementation: every fragment would occupy the entire
viewport. Use bounding-box-sized fragments for production.

Example polygon calculation for a triangle inside its bounding box:

``` javascript
function getTriangleLayout(triangle) {
  const xs = triangle.map(([x]) => x);
  const ys = triangle.map(([, y]) => y);

  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const right = Math.max(...xs);
  const bottom = Math.max(...ys);

  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);

  const polygon = triangle
    .map(([x, y]) => {
      const localX = ((x - left) / width) * 100;
      const localY = ((y - top) / height) * 100;
      return `${localX}% ${localY}%`;
    })
    .join(", ");

  return {
    left,
    top,
    width,
    height,
    polygon,
    originX: triangle.reduce((sum, point) => sum + point[0], 0) / 3 - left,
    originY: triangle.reduce((sum, point) => sum + point[1], 0) / 3 - top,
  };
}
```

When positioning the background image on each fragment, account for the
fragment's offset from the viewport. Test the crop carefully; incorrect
background positioning will make the screenshot look misaligned.

### Step 5 --- Animate the fragments with GSAP

Animate each fragment with independent movement and rotation.

Recommended properties:

-   `x` and `y`: move fragments away from the viewport.
-   `rotationX`, `rotationY`, and `rotationZ`: create 3D rotation.
-   `z`: move fragments toward or away from the camera.
-   `opacity`: fade fragments as they leave.
-   `scale`: optional subtle size change.
-   `stagger`: vary the start time across fragments.
-   `ease`: use an accelerating ease such as `power3.in`.

Example animation concept:

``` javascript
gsap.to(shards, {
  x: () => gsap.utils.random(-500, 500),
  y: () => gsap.utils.random(-600, 600),
  z: () => gsap.utils.random(-300, 300),
  rotationX: () => gsap.utils.random(-180, 180),
  rotationY: () => gsap.utils.random(-180, 180),
  rotationZ: () => gsap.utils.random(-180, 180),
  opacity: 0,
  duration: 1.1,
  stagger: {
    each: 0.002,
    from: "random",
  },
  ease: "power3.in",
});
```

Use a GSAP timeline so the new page reveal, shatter, and cleanup are
coordinated. Kill or clean up the timeline when the component unmounts.

### Step 6 --- Place the next page underneath

The new page should be rendered before the fragments animate away.

Layer order:

``` text
Top:     Glass fragment overlay
Middle:  New active page
Bottom:  Portfolio background
```

The overlay should be `position: fixed`, cover the viewport, and use a
high `z-index`. Disable pointer events on the overlay so it does not
interfere with the transition controller.

### Step 7 --- Coordinate navigation and animation

Create one reusable transition controller. Its responsibilities should
be:

1.  Ignore a navigation request if a transition is already running.
2.  Capture the current page.
3.  Generate fragments using the current viewport dimensions.
4.  Set the new active page or route.
5.  Render the captured fragments over the new page.
6.  Run the GSAP timeline.
7.  Remove the overlay after the animation.
8.  Re-enable navigation.
9.  Handle capture or animation errors without leaving the interface
    locked.

Pseudo-flow:

``` text
User selects destination
        |
        v
Is a transition already running?
        |
   No   |   Yes -> Ignore request
        v
Capture current page
        |
        v
Generate triangular fragments
        |
        v
Render destination underneath overlay
        |
        v
Animate fragments outward
        |
        v
Remove overlay
        |
        v
Enable navigation
```

Use a `try/finally` pattern in the transition controller so the
transition lock is always released, even if capture or animation setup
fails.

### Step 8 --- Add CSS for perspective and glass styling

Starter CSS:

``` css
.shatter-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  pointer-events: none;
  perspective: 1200px;
  transform-style: preserve-3d;
}

.glass-shard {
  position: absolute;
  overflow: hidden;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  will-change: transform, opacity;
}
```

For a premium appearance, add:

-   Thin translucent borders along triangle edges.
-   Subtle white highlights.
-   Small, soft shadows.
-   Controlled depth and perspective.
-   Optional short motion blur during the fastest part of the movement.
-   A restrained light flash at the start of the fracture.

Avoid strong blur or glow on every fragment. Too many effects can reduce
performance and make the page look noisy.

------------------------------------------------------------------------

## 6. Suggested timing

Use this as a starting point and tune it against the actual portfolio
design.

    Approx. time Event
  -------------- ------------------------------------------
          0.00 s Capture has completed; transition starts
          0.10 s Fracture begins
          0.30 s Fragments move and rotate
          0.60 s New page becomes clearly visible
    1.10--1.40 s Fragments finish disappearing
          1.40 s Remove overlay and unlock navigation

The capture and fragment-generation work happens before the visible
animation. Keep that preparation fast so the visitor does not see a long
pause before the effect begins.

------------------------------------------------------------------------

## 7. Portfolio navigation design

Suggested full-screen pages:

  Page         Suggested content
  ------------ --------------------------------------------------------
  Home         Name, role, short introduction, primary call to action
  About        Background, education, and introduction
  Skills       Technologies and technical strengths
  Experience   Professional experience and responsibilities
  Projects     Selected projects, descriptions, and links
  Contact      Contact details and social links

Navigation should support:

-   Clicking navigation links.
-   Next and previous controls.
-   Keyboard arrow keys, where appropriate.
-   Browser back and forward if routes are used.
-   Touch gestures on mobile, if they do not conflict with normal
    controls.

Do not make the transition the only way to navigate. Keep visible
navigation and accessible links.

------------------------------------------------------------------------

## 8. Performance and responsive behavior

Glass-shatter animations can be expensive because they animate many
elements at once.

Recommended starting settings:

  Device      Starting fragment count
  --------- -------------------------
  Desktop                     80--120
  Tablet                       50--80
  Mobile                       25--45

These are starting targets, not guaranteed performance limits. Profile
on real devices and adjust.

Optimization checklist:

-   Capture only the visible viewport.
-   Avoid unnecessarily high screenshot resolution.
-   Keep the fragment count modest.
-   Animate `transform` and `opacity` where possible.
-   Avoid animating layout properties such as `top`, `left`, `width`,
    and `height`.
-   Use `will-change` only on elements that are about to animate.
-   Remove fragment elements immediately after the transition.
-   Avoid running multiple transitions simultaneously.
-   Recalculate dimensions after viewport changes.
-   Test on lower-powered Android devices and mobile browsers.

### Reduced motion

Respect the user's system preference:

``` css
@media (prefers-reduced-motion: reduce) {
  .shatter-overlay {
    display: none;
  }
}
```

Also implement a JavaScript-level reduced-motion path in the transition
controller. When reduced motion is enabled, navigate immediately or use
a very short crossfade instead of the shatter effect.

------------------------------------------------------------------------

## 9. Important implementation issues

### Screenshot capture and CORS

External images may be blocked from being included in a screenshot. Use
same-origin assets or image hosts that permit cross-origin access. Test
all portfolio images and fonts.

### Incorrect fragment cropping

Each triangle must show the correct part of the screenshot. Calculate
its bounding box and background offset carefully.

### Transition lock

Prevent repeated clicks while the animation is running. Always release
the lock after success or failure.

### Route and browser history

If using React Router, make sure the URL, rendered page, and browser
history remain synchronized. Handle back/forward navigation separately
from ordinary link clicks if needed.

### React Strict Mode

In development, effects may mount and clean up more than once. Ensure
GSAP timelines and fragment elements are cleaned up correctly.

### Viewport changes

If the viewport changes during capture or animation, either cancel and
rebuild the transition or use the captured dimensions consistently until
the animation finishes.

------------------------------------------------------------------------

## 10. Testing checklist

### Functional

-   [ ] Home to About transition works.
-   [ ] About to Projects transition works.
-   [ ] Every navigation destination renders correctly.
-   [ ] Rapid repeated clicks do not create overlapping transitions.
-   [ ] Navigation works after the transition finishes.
-   [ ] Browser back and forward work when using routes.
-   [ ] Failed screenshot capture does not leave navigation locked.

### Visual

-   [ ] The captured page matches the visible page.
-   [ ] Triangular fragments align without gaps or incorrect crops.
-   [ ] Fragments move in varied directions.
-   [ ] 3D rotation looks natural.
-   [ ] The destination page is visible underneath.
-   [ ] The overlay disappears completely after the animation.
-   [ ] The effect looks good on light and dark pages.

### Responsive and accessibility

-   [ ] Desktop layout works.
-   [ ] Tablet layout works.
-   [ ] Mobile layout works.
-   [ ] Reduced-motion preference is respected.
-   [ ] Navigation is keyboard accessible.
-   [ ] Focus remains sensible after navigation.
-   [ ] Text and links remain usable without the animation.

### Performance

-   [ ] No visible pause before the transition starts.
-   [ ] No major frame drops on target devices.
-   [ ] Fragment elements are removed after use.
-   [ ] No memory growth after repeated transitions.
-   [ ] Large images do not make capture excessively slow.

------------------------------------------------------------------------

## 11. Recommended development milestones

Implement the feature in stages rather than building every visual detail
at once.

### Milestone 1 --- Basic page transitions

-   Set up full-screen page navigation.
-   Capture the current page.
-   Render the capture as an overlay.
-   Reveal the next page underneath.
-   Confirm navigation and cleanup work.

### Milestone 2 --- Triangular shatter

-   Add Delaunator.
-   Generate triangular fragments.
-   Correctly crop the screenshot into each fragment.
-   Animate fragments with GSAP.

### Milestone 3 --- Cinematic polish

-   Add 3D rotation and depth.
-   Add glass-edge highlights and shadows.
-   Tune stagger, timing, and easing.
-   Add a subtle next-page reveal.

### Milestone 4 --- Production readiness

-   Add mobile-specific fragment counts.
-   Add reduced-motion behavior.
-   Handle capture failures and rapid navigation.
-   Test CORS, browser history, and responsive layouts.
-   Profile performance on real devices.

------------------------------------------------------------------------

## 12. Final recommendation

Build the first working version with:

**React + GSAP + html-to-image + Delaunator + CSS 3D transforms.**

Keep the transition logic in one reusable controller. Keep page content
independent from the animation so you can add, remove, or redesign
portfolio pages without rewriting the transition system.

The initial goal should be a reliable triangular shatter transition. Add
realistic reflections, lighting, depth, and more advanced physics only
after navigation, screenshot capture, fragment cropping, and cleanup are
working correctly.

------------------------------------------------------------------------

# 13. Additional animation --- Interactive silk / fabric page pull

## 13.1 What the reference animation does

The second reference is a **fabric pull / page-warp transition**. It
should be treated as a separate transition style from the glass shatter
effect.

The visual sequence is:

1.  The current page looks like a flat printed sheet.
2.  The pointer approaches or grabs a defined area of the page.
3.  The page surface bends toward the pointer, as if made from soft
    fabric or flexible paper.
4.  The surface develops a curved fold with highlights and shadows.
5.  The page is pulled aside, revealing the next page underneath.
6.  The old page leaves the viewport and the new page becomes
    interactive.

Useful names for this effect include **Fabric Page Pull**, **Cloth
Deformation**, **Interactive Page Warp**, and **Page Curl**. It is more
than a simple CSS skew: the surface needs to deform locally around the
pointer.

## 13.2 Recommended implementation technology

For a convincing effect, add **Three.js** and use a subdivided plane
mesh with a custom vertex shader.

``` bash
npm install three
```

Keep the existing stack:

-   React --- page and navigation state.
-   GSAP --- transition timeline and sequencing.
-   html-to-image --- screenshot texture of the outgoing page.
-   Three.js --- deformable mesh and WebGL rendering.
-   CSS --- page layout, controls, and fallback transition.

Why use Three.js here?

A normal DOM element can rotate or skew, but it cannot naturally bend
different parts of a page by different amounts. A subdivided 3D mesh can
move its vertices based on pointer position and create a continuous
curved surface.

A CSS/SVG displacement filter can be used as a lighter visual
approximation, but it will not provide the same controllable 3D
cloth-like deformation.

## 13.3 How the effect should behave

Use two interaction phases:

### Phase A --- Pointer grab

-   Define a grab area, such as the right edge or a visible page corner.
-   When the pointer enters the grab area, show a subtle fold cue.
-   On pointer down, store the pointer's initial position and mark the
    page as grabbed.
-   While dragging, update the shader's pointer uniform.
-   Deform nearby mesh vertices more strongly than distant vertices.
-   Keep the opposite edge relatively anchored so the page appears
    attached.

### Phase B --- Pull to navigate

-   If the pointer passes a chosen drag threshold, complete the page
    pull.
-   Animate the grabbed edge off-screen.
-   Reveal the destination page underneath.
-   Finish the deformation and dispose of the old screenshot texture.
-   If the user releases before the threshold, animate the page back to
    its flat state.

Do not navigate on a casual hover. A deliberate drag makes the
interaction understandable and avoids accidental page changes. You can
also provide a normal navigation link that triggers the same pull
animation for keyboard and touch users.

## 13.4 Rendering architecture

Use the same page capture process from Section 5, Step 2. The captured
screenshot becomes a texture on a subdivided plane.

Layer order:

``` text
Top:     Three.js canvas containing the deforming screenshot mesh
Middle:  Destination page
Bottom:  Portfolio background
```

Suggested component structure:

``` text
src/
├── components/
│   └── transitions/
│       ├── TransitionController.jsx
│       ├── GlassShatterTransition.jsx
│       ├── FabricPullTransition.jsx
│       ├── FabricCanvas.jsx
│       └── shatterUtils.js
```

Keep a shared `TransitionController` responsible for navigation locking,
screenshot capture, destination selection, reduced-motion handling, and
cleanup. The glass and fabric effects should be separate renderers
selected by the transition mode.

## 13.5 Three.js implementation procedure

### Step 1 --- Create a subdivided plane

Create a plane whose aspect ratio matches the captured screenshot.
Subdivide it sufficiently so the surface can bend smoothly.

Conceptual setup:

``` javascript
const geometry = new THREE.PlaneGeometry(
  viewportWidth,
  viewportHeight,
  80, // horizontal segments
  60  // vertical segments
);
```

These segment counts are initial values. Profile the effect and reduce
them on mobile.

### Step 2 --- Use the screenshot as a texture

Load the captured image into a Three.js texture and apply it to a `Mesh`
using a `ShaderMaterial`.

``` javascript
const texture = new THREE.TextureLoader().load(screenshotUrl);

const material = new THREE.MeshBasicMaterial({
  map: texture,
  side: THREE.DoubleSide,
});
```

This material is suitable for checking the screenshot mapping first. For
the finished deformation, use a `ShaderMaterial` so vertex positions can
be modified in the vertex shader.

Remember to dispose of the texture, geometry, material, renderer, and
event listeners when the transition ends.

### Step 3 --- Track pointer position

Convert pointer coordinates from browser pixels to normalized device
coordinates or plane-local coordinates. Update shader uniforms such as:

-   `uPointer` --- current pointer or grab position.
-   `uGrabOrigin` --- initial pointer-down position.
-   `uDrag` --- normalized drag distance and direction.
-   `uTime` --- animation time.
-   `uPullStrength` --- amount of deformation.
-   `uResolution` --- viewport dimensions.

Use pointer events (`pointerdown`, `pointermove`, `pointerup`, and
`pointercancel`) so mouse, pen, and touch can share the same interaction
logic.

### Step 4 --- Deform the mesh

In the vertex shader, calculate the distance between each vertex and the
grab point. Use a smooth falloff so vertices near the pointer move more
than distant vertices.

A useful deformation model combines:

1.  A local pull toward the pointer.
2.  A curved fold around the grab line.
3.  A small depth displacement to create a raised fabric-like ridge.
4.  A smooth falloff that keeps the far side of the page stable.

Conceptual shader pseudocode:

``` glsl
float distanceToGrab = distance(position.xy, uPointer);
float influence = 1.0 - smoothstep(0.0, uRadius, distanceToGrab);

vec3 warped = position;
warped.xy += uDrag * influence * uPullStrength;
warped.z += sin(influence * 3.14159) * uFoldHeight;
```

This is a deformation starting point, not a complete cloth simulation. A
polished page pull needs the deformation to be calculated in consistent
local coordinates, with a fold direction derived from the drag vector.
Add constraints near the anchored edge to prevent the whole sheet from
translating uniformly.

### Step 5 --- Add fold lighting

A convincing fabric effect needs visual cues that communicate curvature.

Add shader lighting or a small secondary shading calculation based on
the deformed surface normal. Use:

-   A soft highlight along the raised fold.
-   A darker crease on the opposite side.
-   Subtle shading toward the pulled edge.
-   Optional low-amplitude ripples, kept restrained.

Avoid strong metallic reflections: the reference resembles soft paper or
fabric rather than glass.

### Step 6 --- Complete or cancel the pull

Use GSAP to animate `uPullStrength` and the drag completion value.

-   On a successful pull, continue the drag direction until the old page
    mesh leaves the viewport.
-   On a cancelled pull, animate the deformation uniforms back to their
    neutral values.
-   Only change the active page once the pull has crossed the completion
    threshold or the programmatic navigation animation has begun.
-   Keep navigation locked until the renderer has been removed and the
    new page is ready.

## 13.6 Interaction and navigation pseudocode

``` text
Pointer enters grab area
        |
        v
Show subtle fold affordance
        |
        v
Pointer down: store grab origin
        |
        v
Pointer moves: deform mesh
        |
        v
Pointer released
        |
        +---- Drag below threshold
        |          |
        |          v
        |     Animate page flat again
        |
        +---- Drag exceeds threshold
                   |
                   v
             Capture destination
                   |
                   v
             Complete page pull
                   |
                   v
             Reveal destination
                   |
                   v
             Dispose old mesh
                   |
                   v
             Unlock navigation
```

For ordinary navigation links, run a programmatic pull in the direction
of the destination. Do not require the user to discover the drag gesture
before they can use the portfolio.

## 13.7 Alternative lightweight approximation

If a WebGL implementation is too heavy for the first release, prototype
the interaction with an SVG filter using `feTurbulence` and
`feDisplacementMap`, or a CSS transform with a clipped fold overlay.

This can suggest a warped page, but it will not reproduce a continuous
3D fabric surface. Treat it as a fallback, not as the final
reference-matched effect.

## 13.8 Fabric pull acceptance checklist

-   [ ] The page looks flat before interaction.
-   [ ] A clear grab area or fold affordance is visible.
-   [ ] Pointer down captures the grab origin.
-   [ ] Dragging bends the page locally rather than moving the entire
    page as one flat block.
-   [ ] The fold has a subtle highlight and crease shadow.
-   [ ] Releasing early restores the page.
-   [ ] Pulling beyond the threshold reveals the next page.
-   [ ] Keyboard and touch users have an equivalent navigation path.
-   [ ] The canvas and GPU resources are cleaned up after navigation.
-   [ ] The effect has a reduced-motion fallback.
-   [ ] Mobile devices use a lower mesh resolution and are
    performance-tested.

------------------------------------------------------------------------

# 14. Combining both transition styles

The portfolio can support both effects as two navigation transition
modes.

  -----------------------------------------------------------------------
  Transition              Best use                Interaction
  ----------------------- ----------------------- -----------------------
  Glass shatter           Dramatic section or     Click a navigation link
                          page changes            or next/previous
                                                  control

  Fabric page pull        Editorial, premium,     Drag a page edge or use
                          magazine-like           a navigation link that
                          navigation              triggers the pull
  -----------------------------------------------------------------------

Suggested portfolio experience:

-   Home → About: Fabric pull.
-   About → Skills: Glass shatter.
-   Skills → Experience: Glass shatter.
-   Experience → Projects: Fabric pull.
-   Projects → Contact: Fabric pull.

These are design suggestions. Keep the transition mode configurable so
you can change it after testing.

## 14.1 Shared transition controller

The shared controller should expose a small API:

``` javascript
navigateTo(destination, {
  transition: "shatter",
});

navigateTo(destination, {
  transition: "fabric",
});
```

The controller should:

1.  Validate the destination.
2.  Check whether another transition is active.
3.  Capture the outgoing page.
4.  Prepare the destination page.
5.  Select the requested transition renderer.
6.  Run the animation.
7.  Clean up the renderer and screenshot resources.
8.  Update browser history if using React Router.
9.  Unlock navigation.

Keep route state separate from animation state. The animation should
never become the source of truth for which page is active.

## 14.2 Final technology stack

  Technology                Responsibility
  ------------------------- ------------------------------------------
  React                     Portfolio UI and page state
  React Router (optional)   URLs and browser history
  GSAP                      Timeline and transition sequencing
  html-to-image             Screenshot capture
  Delaunator                Triangular glass fragments
  Three.js                  Fabric mesh deformation
  CSS                       Layout, overlay, controls, and fallbacks

## 14.3 Recommended build order

1.  Finish normal full-screen page navigation.
2.  Implement and test screenshot capture.
3.  Complete the glass-shatter effect.
4.  Build the fabric mesh using a static screenshot texture.
5.  Add pointer-driven deformation.
6.  Add pull completion and cancel behavior.
7.  Connect both effects to the shared transition controller.
8.  Add responsive quality settings and reduced-motion support.
9.  Test on desktop, tablet, and mobile devices.
10. Tune the visuals to match the reference clips.

**Final direction:** Build two distinct, reusable transition effects
rather than trying to combine glass shards and fabric deformation into
one animation. This keeps the implementation maintainable and lets each
effect look intentional.
