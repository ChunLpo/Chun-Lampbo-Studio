# Chun Studio: Interactive 3D Desk Portfolio (handoff brief)

## 1\. What this is

A personal portfolio site for **Chun Studio** (game/film illustrator: splash art, key art, card illustration, concept art, visual development). Target audience: international game studios, art directors, film/game clients.

The site is **one 3D room** built around the artist's desk. Visitors explore the portfolio by clicking real objects (books, monitor, tablet, pinboard, lamp) instead of scrolling a normal page. The mood is cozy and handcrafted, like a real artist's corner.

Current state: a **single self-contained HTML file** (\~15.4 MB, Three.js + GSAP, GLB embedded as base64). It was built to fit the 16 MB limit of a hosted artifact. **Moving to real hosting is the main next step** (see section 8).

The owner designs in Figma and is **not a programmer**. Explain changes in plain language and keep the code easy to maintain.

## 3\. Art direction

* **World/ambient color:** `#968FB9` as hemisphere light.
* **Font:** Montserrat everywhere (CSS and canvas text).
* **Language:** all UI text in **English** (owner writes Vietnamese but the audience is international).
* **Night mode:** background crossfades to a night village painting; scene lights dim, desk lamp becomes the hero light.
* **Nav:** "Chun Studio" logo top-left in white; Service / Portfolio / About me / Contact top-right; Contact button bottom-left. Top bar has a dark gradient (\~0.30 opacity, 130 px) with `backdrop-filter: blur(10px)`.
* **Lens look (post-processing):** chromatic aberration near zero at the center and growing toward the edges, soft edge blur, vignette, animated film grain. Current values: `caCenter 0.0002`, `caEdge 0.0095`, `grain 0.07`, `vignette 0.22`. The owner has asked for these to be pushed up twice, so they like a noticeable analog look.

## 4\. Camera

* Home view (estimated by hand from a Blender screenshot): position `\\\[.34, 4.69, 10.9]` (moved 2 units closer at startup), target `\\\[.34, 3.64, -1.1]`, fov `22.9`.
* Orbit limited to ±67.5° horizontally (135° total)±50.5° vertically
* . Zoom locked to about ±3 scroll notches around the default distance.

## 5\. Lighting

* **Window sun:** warm SpotLight through the window, VSM shadow. Fake occluder planes around the window opening shape the light patch on the desk; the window frame also casts its own shadow.
* **Fill light:** soft sage/grey-green spot from back-right (matches the owner's Blender area light).
* **Bed spotlight:** narrow warm spot aimed at the double bed. Three.js cannot restrict a light to one object, so it is a cone approximation and also lights nearby floor/wall.
* **Window ambient:** warm point light, day only.
* **Desk lamp:** amber spot, clickable on/off with glow sprite.
* Day/night: window sun, fill, bed and window ambient fade out at night; lamp gets stronger.
* Surroundings (walls, floor, ceiling, sofa, shelf) are darkened to 93% at runtime.
* Fake soft AO: contact-shadow planes under desk objects (no real AO maps exist; baking AO in Blender is recommended).

## 6\. Interactions (all must keep working)

* **Books (6):** click lifts the book to the front; click again opens it. Opening uses the open-book model with a skinned page-flip. Each book has 4 pages of project info (title, role, description, artwork, 3 process images). Books open front-on and upright. Lifted objects render in a separate foreground scene so they always sit on top; the background darkens in day mode, and in night mode the lifted object gets its own light.
* **Monitor (Dell):** zoom in to a canvas-rendered desktop on the screen. Three windows: **Photoshop** (3 tabs × 3 layers), **Blender** (2 layers), **Chrome** (social icons, email field, Services). Dock with 4 icons (Ps, Bl, Cr, Sv) switches windows. The email field is a real `<input>` overlaid on the screen.
* **Drawing tablet (Wacom):** zoom in; a round brush cursor erases a paper cover to reveal the artwork underneath. "Cover again" resets it.
* **Notebook:** click lifts it to the center.
* **Desk lamp:** click toggles on/off.
* **Pinboard:** zoom in; 4 clusters of pinned papers highlight on hover.
* **Drawers (4):** click to slide open/close, with sound.
* **Mood switch:** wall switch left of the window toggles day/night with a background crossfade.
* **iPad:** the original mesh was parented to the sky plane and distorted, so a stand-in is built in code with artwork `18.png` on screen. The iPad and pinboard from the owner's file are intentionally not replaced.
* **Ambient animation:**
* **Navigation wiring:**

  * Service → open the monitor on the Services window.
  * Portfolio → zoom to the books.
  * About me → zoom to the pinboard.
  * Contact → open the monitor on the Chrome window.
* **FX button** (bottom-right): Effects on / low / off; auto-downgrades on slow devices; LITE mode on mobile/low-core.

## 8\. Known issues and suggested next steps

1. **Hosting:** replace the base64-embedded assets with real files on a host/CDN. This removes the 16 MB limit and allows a much more detailed model. Use Draco or Meshopt for geometry and KTX2 for textures.
2. **Model detail:** the web GLB was crushed from 277 MB to \~11 MB, so large plants, the decor shelf and vases look blobby and textures max out at \~384 px. Better decimation in Blender (retopo or LOD) is preferable to automatic clustering.
3. **Real content:** books, Photoshop layers, Blender renders, iPad screen and the Chrome hero image are still colored placeholders. Images must be real files once hosted.
4. **Contact form:** the email field only validates the format. It needs a backend or email service (e.g. Formspree, Resend) to actually send.
5. **Social links:** placeholder badges; real URLs not yet set.
6. **AO:** only two materials have occlusion textures. Baking AO in Blender and exporting it as `occlusionTexture` would replace the fake contact shadows.
7. **Procedural Blender materials** (mug, coaster, some plastics/metals) export without a base color, so code approximations are used. Baking them to textures in Blender would be cleaner.
8. **Mobile:** LITE mode exists, but touch interactions (orbit limits, zoom lock, drag-erase on the tablet) need real-device testing.
9. **Performance:** the new model has \~240 meshes and many shadow casters. Check frame rate on mid-range laptops and consider merging static meshes and baking shadows.

## 9\. Working style the owner prefers

* When an effect (visual or motion) is needed, **suggest libraries or places to find source code and inspiration** (e.g. GSAP, Three.js examples, postprocessing, Codrops, Shadertoy), then help add it.
* Give short, plain explanations; the owner thinks visually (Figma) rather than in code.
* Do not hand over big code files unless asked.

