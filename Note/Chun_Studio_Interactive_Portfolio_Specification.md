# CHUN STUDIO — INTERACTIVE PORTFOLIO
## Master Design Brief, Narrative Architecture & Interaction Specification

**Document type:** Product / Experience Design Specification  
**Project:** Chun Studio — Interactive 3D Artist Portfolio  
**Primary goal:** Present a professional artist portfolio through an immersive, cozy, retro-inspired interactive studio.  
**Current phase:** Narrative structure, information architecture, interaction mapping and implementation planning.  
**Implementation partner:** Claude  
**Important:** This document defines the intended experience. It is not permission to replace the existing project, redesign the scene arbitrarily, or implement every feature at once.

---

# 1. PROJECT OVERVIEW

## 1.1 Core concept

The website is an interactive artist studio that visitors can explore almost like a small point-and-click adventure game.

The room is not merely a decorative 3D background. It is the main interface through which visitors discover the artist, view selected artwork, understand the creative process, learn about the artist's career and eventually get in touch.

The experience should combine:

- A cozy, stylized, retro-inspired 3D environment.
- A believable artist's workspace with interactive physical objects.
- A fictional desktop computer that acts as the main portfolio hub.
- Environmental storytelling through objects, notes, books and small discoveries.
- A clear, professional presentation suitable for art directors, game studios and potential illustration clients.
- Optional secrets and interactions that reward curiosity without obstructing essential information.

The point-and-click adventure reference concerns how interactions connect and how the environment tells a story. The website should not become a full puzzle game that visitors must solve to access the portfolio.

## 1.2 The fundamental design challenge

The room contains many potentially interesting objects, but visitors have different intentions.

### Audience A — Art directors and professional clients

They may only have a short amount of time. They need to understand quickly:

- Who is this artist?
- What kind of work does the artist do?
- Is the work relevant to our project?
- What does the artist's process look like?
- How can we contact or hire the artist?

They must be able to access the most important information without exploring every object.

### Audience B — Curious visitors and art enthusiasts

They may want to spend more time in the room, inspect objects, view sketches and discover personal details.

They should find meaningful optional interactions and hidden connections that reward exploration.

**Core principle:** Make the essential story easy to follow and the deeper story rewarding to discover. Never require curiosity as the price of accessing professional information.

## 1.3 Experience hierarchy

The room should have three layers.

**Layer 1 — Essential portfolio**
1. Discover the studio and its purpose.
2. View selected works.
3. Explore the creative process.
4. Learn about the artist and career direction.
5. Contact the artist or explore relevant external links.

This journey must be obvious, accessible and relatively short.

**Layer 2 — Optional personal discovery**

Visitors can discover additional artwork, research, sketches, career details and personality through books, the pinboard, notes, the drawer and environmental interactions. These details enrich the artist's identity without being prerequisites.

**Layer 3 — Future polish and character animation**

Atmospheric effects, detailed sound design, advanced animation, the duck character's custom model and animation, and more elaborate environmental reactions should be implemented after the underlying experience works.

---

# 2. CREATIVE DIRECTION AND NARRATIVE

## 2.1 Working narrative: A day in an artist's studio

The current narrative direction is a day in the artist's workspace.

The visitor enters a studio that already feels lived in. The desk, computer, books, coffee, pinboard and personal objects imply an ongoing creative practice rather than a showroom designed exclusively for visitors.

The computer contains the artist's professional output. Physical objects reveal aspects of the process and personal history that a conventional portfolio website would usually separate into different pages.

The story should emerge from the relationship between objects and content rather than relying on long explanatory text.

The studio should feel authentic, slightly messy in a controlled way, warm and personal. It should remain professional enough to support an artist seeking work from game studios and other commercial clients.

This is not a horror environment, a dark mystery room or a conventional corporate portfolio.

## 2.2 Five narrative chapters

These are conceptual chapters, not necessarily five separate 3D rooms or five mandatory full-screen transitions.

### Chapter 00 — Arrival: Enter the studio

**Purpose:** Establish the environment and explain how to begin.

The visitor sees the main studio scene. The space should communicate its visual identity before asking for interaction.

A subtle initial cue points toward the computer as the primary starting point. Possible details include a computer screen that suggests there is work to explore, a restrained notification or visual cue, a brief contextual instruction, and subtle environmental animation.

The opening must not overwhelm the visitor with simultaneous prompts.

**Desired outcome:** The visitor understands that the computer is the main route into the portfolio, while the rest of the room contains optional discoveries.

### Chapter 01 — The Work: Selected Works

**Purpose:** Show the strongest artwork quickly.

The computer is the main destination for the professional portfolio. The desktop contains a curated set of projects or project folders. Opening a project should reveal its artwork and relevant information without requiring a complicated simulation of an actual operating system.

For each project, prioritize:
- Artwork presented at a suitable size.
- Project or artwork title.
- Relevant project context.
- The artist's role and contribution, where applicable.
- A concise description if it adds useful context.
- A route to relevant process material, if available.

Keep this section visually strong and efficient. Avoid lengthy introductory copy before the artwork appears.

**Desired outcome:** An art director can review the artist's work without exploring unrelated objects or solving anything.

### Chapter 02 — The Process: How the work is made

**Purpose:** Demonstrate artistic thinking, problem-solving and production skills.

This chapter connects selected artwork to supporting process material. Possible content includes Photoshop layer structures, sketches, composition explorations, Blender blockouts, lighting studies, research, visual development, alternative versions and relevant artbook pages.

The computer provides the main process view through simplified Photoshop- and Blender-inspired interfaces. Physical books provide complementary material rather than duplicate copies of the same portfolio.

**Important tablet rule:** The tablet is only a video player. It is not another painting-reveal mechanic, interactive drawing surface or separate process interface. The artist will provide the videos. It may show a few default video choices that visitors can select from. The tablet must remain a secondary feature, not compete with the computer, books or other main narrative devices.

**Desired outcome:** Visitors understand not only what the artist can produce, but also how the artist approaches the work.

### Chapter 03 — The Artist: Identity and career

**Purpose:** Introduce the person behind the artwork.

The physical environment tells this part of the story. Potential sources of information include the pinboard, a cardboard card box, the notebook, artbooks, sketches and small environmental details.

The content should be specific and credible rather than generic self-promotion. Essential information such as background, capabilities, career direction and preferred collaborations should remain easy to find.

**Desired outcome:** Visitors understand who the artist is, what the artist does and why the artist may be suitable for their project.

### Chapter 04 — The Next Project: Contact and collaboration

**Purpose:** Convert interest into a practical next step.

Chrome on the computer can contain social links, bookmarks and contact-related information. A clear contact action should remain available without requiring visitors to complete the entire narrative.

The idea of letting visitors enter an email address to receive an introduction or pitch email is not yet fully specified. Do not simulate a successful email submission or promise that an email has been sent unless a real, verified service implements that behavior. The final feature requires a clear purpose, consent, data handling and delivery mechanism.

**Desired outcome:** The visitor can contact the artist, view relevant external profiles or take another clearly defined next step.

---

# 3. INTERACTION DESIGN PRINCIPLES

## 3.1 One primary goal at a time

At any point in the guided journey, emphasize one main action. A secondary hint may indicate an optional discovery.

Examples:
- At arrival: open the computer.
- In the computer: view selected works.
- Inside a project: inspect the artwork or open its process material.
- During the artist chapter: inspect the pinboard or profile cards.
- Near the end: contact the artist.

Do not make every interactive object glow, pulse, bounce, display a tooltip or demand attention simultaneously.

## 3.2 Discovery should be optional

Optional interactions may reveal a hidden sketch, personal note, visual joke, detail about the artist's working habits or relationship between physical and digital objects.

They must never be the only way to access Selected Works, essential artist information, core process examples, contact information or important professional links.

## 3.3 No blind clicking

Interactive objects should provide appropriate feedback when visitors hover over or focus them. Depending on the object, feedback may include a subtle outline or highlight, cursor change, gentle movement, concise tooltip or a visual indication that the object can be opened.

Do not add labels to every object by default. Use them where they clarify an otherwise ambiguous interaction. On touch devices, where hover is unavailable, interactions must remain discoverable.

## 3.4 Persistent navigation

Visitors should always have a reliable way to return to the main studio and access the notebook menu.

At minimum:
- A consistent return-to-studio action.
- A notebook or equivalent persistent navigation control.
- A clear close or back action for opened panels.
- Direct access to core portfolio content and contact information.

Navigation must not depend on remembering a sequence of previous interactions.

## 3.5 No interruption during artwork viewing

Do not display unsolicited prompts, automatic pop-ups or unrelated animations over an artwork while the visitor is trying to inspect it. Environmental animations should remain subtle while the visitor is reading, watching a video or reviewing process material.

## 3.6 Interaction must remain optional

The site should remain usable if sound is muted, effects are disabled, the visitor does not discover secrets, the opening guidance is skipped, some video/process assets are unavailable, or the visitor uses a smaller screen or touch input.

---

# 4. MAIN INTERACTIVE OBJECTS

## 4.1 The computer — Main portfolio hub

**Priority:** Critical  
**Implementation phase:** Early

The computer is the primary professional interface. It should feel like a stylized desktop environment without requiring a full operating-system simulation.

### Desktop

The desktop should contain:
- Clearly identifiable project folders or shortcuts.
- A bottom taskbar.
- Shortcuts for Photoshop, Blender and Chrome.
- A visually coherent desktop style that belongs to the room's retro/cozy art direction.

Avoid implementing unnecessary OS behavior such as arbitrary draggable windows, complicated window management, fake system settings or a fully simulated file system unless it materially improves the experience.

### Project folders

Opening a project folder should lead to a clear project presentation.

Each project should ideally have one canonical content record, containing its title, artwork, description, relevant metadata and available process assets. The same project may be reached through multiple routes, but it must not become several disconnected copies of the same content.

### Photoshop

Photoshop is a simplified process viewer.

Its purpose is to show selected process material, such as:
- Layer organization.
- Sketch to final progression.
- Color or lighting passes.
- Selected stages of a project.

It does not need to reproduce the complete Photoshop interface. Use recognizable visual language and enough interface detail to establish the concept.

Only include layers or stages that are genuinely useful to the viewer.

### Blender

Blender is a simplified 3D and production-process viewer.

Possible content:
- Blockout or composition.
- 3D reference.
- Lighting setup or lighting progression.
- A selected view of a model or scene.
- A relevant relationship between 3D planning and the final illustration.

Do not build a complete Blender clone. The viewer should understand the production contribution without having to operate a real 3D application.

### Chrome

Chrome provides access to:
- Social profiles.
- Relevant professional links.
- Contact information.
- The eventual email/contact workflow, once its real behavior is decided.

All essential external links must be clearly labeled and functional. Do not invent external destinations.

### Computer interactions

The computer can react when the visitor clicks the physical mouse or keyboard, if that interaction can be implemented reliably. Such reactions are secondary polish, not a prerequisite for using the computer.

---

## 4.2 Books — Curated physical reading experience

**Priority:** Medium  
**Implementation phase:** After the core computer flow

Books should provide a physical, tactile-feeling way to browse artwork and process. Because the computer already contains project folders, the books must have a complementary editorial role rather than duplicating the same gallery.

Potential book identities:

### The Artbook

A curated collection of selected finished artwork presented as pages. This can provide a more intimate, editorial viewing experience than the computer.

### The Sketchbook

Sketches, thumbnails, rough compositions, rejected variants and unfinished experiments. The purpose is to reveal artistic thinking and exploration, not merely repeat finished images.

### The Field Notes

Visual research, moodboards, lighting references, material studies and other visual-development details.

These are proposed content roles, not a requirement to build three separate books immediately. Start with the book that has the strongest available content.

### Book interaction requirements

- Visitors can open a book and browse pages.
- Page transitions should feel deliberate and not slow down access to the content.
- A clear close/back action is always available.
- Content must remain legible at the display size.
- Avoid making page-turn animation a barrier to browsing.
- If no content exists for a proposed book, do not fill it with invented artwork or meaningless placeholder pages.

---

## 4.3 Tablet — Video player only

**Priority:** Low to medium  
**Implementation phase:** Later

The tablet must be deliberately simpler than the other storytelling objects. The room already has multiple narrative devices, so the tablet should not become another major interaction system.

### Required behavior

- Clicking the tablet opens a video-player interface.
- The interface can show a small selection of available videos.
- Visitors can choose a video to play.
- The artist will provide the video files or approved video sources.
- The interface should support the playback controls appropriate to the chosen implementation.
- Visitors can close the player and return to the studio.

### Content strategy

Possible videos include speedpaints, process clips or short artist-made introductions, depending on what the artist eventually supplies.

The initial implementation may use a small number of default video choices, but the available choices should be based on real assets. Do not invent video titles, durations or content and present them as real.

If the artist has not provided video files yet, implement the player structure with a clearly marked development placeholder, or keep the tablet interaction inactive until assets are available. Do not treat placeholder media as final content.

### Explicit exclusions

Do not implement:
- Circular brush reveal.
- Interactive painting or drawing.
- A second artwork gallery that competes with the computer.
- A complex branching narrative.
- A required video that blocks the main portfolio journey.

The tablet is a supporting media player, not a primary narrative hub.

---

## 4.4 Cardboard card box — Professional profile

**Priority:** Medium  
**Implementation phase:** Core narrative, after the computer foundation

The cardboard card box near the computer can contain concise information about the artist. It should feel like a physical set of cards in the workspace.

Proposed card categories:

1. **Profile** — Who the artist is and their artistic direction.
2. **Capabilities** — Types of work the artist can provide.
3. **Experience** — Selected relevant experience, projects or professional history.
4. **Collaboration** — Types of clients, projects or working relationships the artist is interested in.

The categories are a content framework. Fill them with verified information supplied by the artist.

Keep each card concise and scannable. The box should not become a second long-form About page.

The cards can use subtle tactile transitions, but information should remain accessible quickly.

---

## 4.5 Notebook — Persistent navigation and discovery milestones

**Priority:** Critical  
**Implementation phase:** Early, alongside the computer

The notebook is both a navigation device and a progress journal. It is not merely another decorative object.

It has three responsibilities:

1. Give visitors a reliable way to navigate the experience.
2. Explain what meaningful content or discoveries are available.
3. Show progress without making visitors feel forced to complete everything.

### Notebook structure

Proposed sections:

- **Contents / Navigation:** Direct links to the essential chapters.
- **Milestones:** A concise list of meaningful things the visitor can discover.
- **Notes:** Optional personal notes or small pieces of environmental storytelling.
- **Discovery status:** Indicate what has been found and what remains undiscovered.

The exact page layout can be adapted to the existing implementation. The responsibilities above should remain.

### Milestone design

Milestones should represent meaningful content, not every clickable object.

Possible milestone categories:
- View the selected works.
- Explore at least one process example.
- Learn about the artist.
- Discover the career pinboard.
- Open a physical artbook.
- Find an optional studio secret.
- Reach the contact section.

These are initial examples. The final milestone list should reflect the actual content available in the finished experience.

### Progress states

Each milestone can have one of three states:

- **Undiscovered:** The visitor has not yet completed the relevant action.
- **Discovered:** The visitor has encountered or opened the relevant content.
- **Completed:** The visitor has performed the meaningful action required by the milestone, where completion is distinct from merely opening it.

Do not use “completed” for a milestone if the system only knows that an object was clicked.

For example, opening a project folder may count as discovering the project; viewing the project detail may count as completing the “View a selected work” milestone if that is the chosen rule.

### Progress display

The notebook should communicate:
- How many meaningful milestones exist.
- How many have been discovered or completed.
- Which optional discoveries remain available.

For example, a generic progress line could display “4 of 7 discoveries found.” This is illustrative copy only; use the real total calculated from the implemented milestone data.

Do not hardcode a progress total that becomes incorrect when content changes.

### Avoid FOMO

The milestone system is an invitation, not a checklist that must be completed.

Rules:
- Do not prevent visitors from moving forward because a milestone is incomplete.
- Do not mark optional secrets as required.
- Do not make the visitor feel that they have failed by leaving undiscovered items.
- Distinguish essential portfolio milestones from optional discoveries.
- Do not reveal every secret's exact location if that would undermine the discovery experience.
- If the visitor has seen enough to understand the artist's work and contact them, the experience has succeeded.

### Navigation behavior

The notebook must be accessible from the main studio and, where practical, from open content panels.

It should provide direct access to core sections without forcing the visitor to retrace the whole sequence. It must not become a full-screen obstruction that permanently covers the artwork or computer interface.

---

## 4.6 Pinboard — Career story in three clusters

**Priority:** Medium  
**Implementation phase:** After core navigation

The pinboard communicates the artist's development through three visual clusters.

### Cluster A — The Beginning

Purpose: Show foundations, early interests or the start of the artistic journey.

Potential material:
- Early studies.
- Early influences or visual interests.
- Selected learning milestones.
- A small number of relevant notes or images.

### Cluster B — The Practice

Purpose: Show the development of a consistent working practice and relevant experience.

Potential material:
- Selected projects.
- Production experience.
- Skills developed through practice.
- Relevant professional milestones.

### Cluster C — The Direction

Purpose: Explain the artist's current direction and the kinds of projects they want to pursue.

Potential material:
- Current artistic focus.
- Desired collaborations.
- Areas of interest.
- Future-facing creative goals.

The clusters should be understandable even if the visitor does not inspect every individual pin.

Avoid inventing biographical events. Use content provided or confirmed by the artist.

The pinboard should complement the professional card box rather than repeat its content verbatim.

---

## 4.7 Side interactions and ambient objects

**Priority:** Low  
**Implementation phase:** After essential interactions

These interactions give the room life. They should be brief, optional and low-distraction.

### Lamp

- Clicking toggles the lamp state.
- The change should be visible and coherent with the existing lighting approach.
- Do not assume a real-time lighting solution will be performant without testing.
- If the effect is primarily visual, it may use a simpler implementation consistent with the scene.

### Coffee cup

- Clicking can trigger a small sipping interaction or visual reaction.
- Coffee steam may be animated later.
- The interaction should not interrupt navigation or open a large unrelated interface.

### Mouse and keyboard

- Clicking the physical mouse or keyboard may trigger subtle feedback.
- The computer screen should respond only if the connection is reliable and understandable.
- These reactions must not be required to open the computer.

### Plant

- A small sway or environmental movement may be added during the polish phase.
- Avoid constant exaggerated movement.

### Radio

- The radio may play or switch between a small number of music tracks.
- Audio must be user-controlled.
- Sound should not autoplay unexpectedly at a disruptive volume.
- Muting must remain easy and persistent during the session where feasible.
- If no licensed or artist-provided music is available, do not invent a final soundtrack.

### Window switch: day/night mood

- The switch can change the room's day/night atmosphere.
- The change should preserve scene readability and contrast.
- Test the actual lighting and rendering implementation before choosing a technically expensive solution.
- This is an optional mood interaction, not a separate navigation chapter.

### Left cabinet drawer

- Opening the drawer may reveal Easter eggs, notes or small personal objects.
- It should be an optional discovery.
- Do not place essential portfolio or contact information exclusively inside it.

---

## 4.8 Duck mascot — The artist as a character

**Priority:** Deferred  
**Implementation phase:** Final character-art and animation phase

The duck is not a generic cute guide, tutorial character or cheerful mascot.

It represents the artist as a character: visually cute, but emotionally older, tired, experienced and somewhat irritable. The contrast between its cute appearance and weary, grumpy demeanor is an intentional part of the character concept.

The duck should feel like a small, self-contained representation of the artist's personality within the studio.

### Primary idle behaviors

The three main idle concepts are:

1. **Phone:** The duck sits on a chair or lies on the bed while looking at its phone.
2. **Newspaper:** The duck quietly reads a newspaper.
3. **Coffee:** The duck drinks or sips from its own coffee cup.

These are intended as the three principal idle behaviors. The final model, rig, animation style and transitions will be supplied or created by the artist later.

### Interaction reactions

The duck may react to meaningful visitor actions, such as:
- The computer being opened.
- A selected artwork being viewed.
- A visitor discovering a particular object.
- A small interaction happening nearby.

Reactions should express the duck's tired or grumpy personality, rather than defaulting to excited bouncing or overly cheerful gestures.

Do not animate the duck reacting to every single click. Select a small number of meaningful triggers so the character feels intentional.

### Implementation restrictions for the current phase

- Do not build a final duck model.
- Do not generate substitute character art and treat it as approved.
- Do not spend time creating placeholder animations that will be discarded.
- Do not make the duck a required tutorial mechanism.
- Do not block the core portfolio flow on duck behavior.

During early development, preserve the character's future position and interaction hooks where appropriate, but prioritize the website's actual narrative and navigation.

---

# 5. ENVIRONMENTAL STORYTELLING AND OPTIONAL SECRETS

## 5.1 Design inspiration

The project draws inspiration from point-and-click games such as *Bad Dream: Coma* in the sense that objects can be connected across contexts.

A physical clue might lead to a digital object. A note might have a corresponding symbol in a folder. An object discovered in one place might make a later detail more meaningful.

The goal is to make the environment feel authored and interconnected.

This is an interaction-design reference, not a requirement to copy any particular game's puzzles, story, art or mechanics.

## 5.2 Three levels of discovery

### Level 1 — Direct connections

The most important and easiest-to-understand connections.

Examples:
- A selected artwork links to its process material on the computer.
- A project references a relevant sketchbook page.
- A notebook milestone links directly to a relevant section.
- A book page provides a different view of a project already present in Selected Works.

These connections should improve understanding rather than create a puzzle.

### Level 2 — Repeated motifs

A symbol, note or visual motif appears in more than one context.

For example, a symbol might appear on a physical note and a computer folder. Discovering both can reveal an additional sketch or small piece of information.

This should be intuitive in retrospect, but not essential to the main journey.

### Level 3 — One optional multi-step secret

The first version may contain one carefully authored cross-object discovery chain.

Illustrative structure:
1. A small object is found in the drawer.
2. The object contains a symbol or clue.
3. The notebook or another physical object contains a related reference.
4. The visitor finds the matching place on the pinboard or computer.
5. The chain reveals an optional sketch, personal note or other small reward.

This is a conceptual example, not a finalized puzzle. Do not implement this exact chain until its content and logic are approved.

### Rules for secret chains

- The chain is optional.
- It must not gate the portfolio or contact information.
- It should not require pixel-perfect clicking.
- It should provide enough visual context to make the connection plausible.
- The result should be worth the effort.
- It should be testable without guessing undocumented object coordinates.
- Keep the initial release to one multi-step chain unless the experience demonstrates a clear need for more.

---

# 6. CONTENT ARCHITECTURE — A SINGLE SOURCE OF TRUTH

A major risk is duplicating the same artwork in the computer, books, tablet, process viewer and other interfaces.

Avoid maintaining independent copies of a project's content.

## 6.1 Canonical project data

Each artwork/project should have one canonical content record. The same project may be opened from multiple physical or digital entry points, but each entry point should refer to the same record.

A record may include:

- Stable project ID.
- Title.
- Main artwork.
- Short description.
- Project type or category.
- Role or contribution, if relevant.
- Available process assets.
- Available sketches or research.
- Related book pages, where appropriate.
- Optional external link, if one exists and is approved.

This is a conceptual data model. Adapt it to the current codebase rather than rewriting the architecture unnecessarily.

## 6.2 Different entry points, different purposes

| Entry point | Primary purpose |
|---|---|
| Computer project folders | Efficient professional portfolio browsing |
| Photoshop shortcut | Relevant process stages and layers |
| Blender shortcut | 3D, blockout, lighting and composition process |
| Artbook | Curated finished artwork in a physical reading context |
| Sketchbook | Sketches, roughs and alternate explorations |
| Field Notes | Research, moodboards and visual development |
| Tablet | Video playback only |
| Card box | Concise professional identity and capabilities |
| Pinboard | Career progression and current direction |
| Notebook | Navigation, milestones and optional notes |
| Drawer | Optional secrets and small personal discoveries |

A project may appear in more than one place if each presentation serves a different purpose. However, avoid repeating the same gallery with no additional context.

---

# 7. MILESTONE AND INTERACTION STATE MODEL

The notebook's progress indicators and the scene's interactions should use a consistent state model.

## 7.1 Conceptual states

An interaction may use states such as:

- **Idle:** Object is available but not currently active.
- **Highlighted:** The visitor is hovering over, focusing or otherwise targeting it.
- **Open:** The associated panel or content is visible.
- **Discovered:** The visitor has encountered the content.
- **Completed:** The visitor has completed the defined meaningful action, if applicable.

Not every object needs every state. Keep the model as simple as the current codebase permits.

## 7.2 Progress tracking

Track milestone progress through meaningful events rather than raw click counts.

Possible events:
- A selected work has been opened.
- A process example has been viewed.
- A profile card has been opened.
- A pinboard cluster has been explored.
- A book has been opened.
- A secret has been discovered.
- The contact section has been opened.

Decide whether a milestone is complete when its content is opened, viewed or explicitly acted upon. Document the rule for each milestone.

Do not require a visitor to view every artwork to complete a general “Explore Selected Works” milestone unless that is an intentional design decision.

## 7.3 State persistence

For the first version, prefer the simplest reliable approach.

- If progress only needs to survive while the page remains open, session-level state may be sufficient.
- If progress should survive a refresh, use an appropriate persistence mechanism after confirming privacy and implementation requirements.
- Do not add accounts, a backend or remote analytics just to support local discovery progress.
- If persistent storage is not implemented, do not imply that progress will survive a refresh or across devices.

## 7.4 Consistent state across entry points

If a project can be opened from the computer and from a book, the website should recognize it as the same project. Opening the same content should not create duplicate milestones or conflicting project states.

The notebook must reflect the actual content and state of the experience, not a separately hardcoded count.

---

# 8. USER JOURNEYS

## 8.1 Short professional visit

A time-constrained art director should be able to:

1. Enter the studio.
2. Understand that the computer is the main portfolio entry point.
3. Open Selected Works.
4. Inspect one or more relevant projects.
5. Open a relevant process example if desired.
6. Find concise artist information.
7. Contact the artist or open a professional link.

The route should remain direct. The visitor must not have to open the notebook, discover the pinboard, find a secret or watch a video.

## 8.2 Curious exploration

A visitor interested in the environment may:

1. Start with the computer.
2. Open a project and inspect its process.
3. Browse a physical book for sketches or alternative material.
4. Read the pinboard's career story.
5. Inspect the card box.
6. Open the notebook to see progress and remaining discoveries.
7. Explore the drawer or find the optional cross-object secret.
8. Notice the duck's idle behavior and personality.
9. Return to the computer or contact section at any time.

This is a possible route, not a mandatory sequence.

## 8.3 Returning to the portfolio

At any point, a visitor should be able to return to the studio and switch to another content area without replaying the narrative or losing access to essential sections.

---

# 9. VISUAL AND MOTION GUIDELINES

## 9.1 Overall atmosphere

The target is cozy, stylized and retro-inspired, with a polished presentation.

The room should feel warm and lived in without becoming visually muddy, overly dark or cluttered. The interface should complement the existing 3D scene rather than compete with it.

## 9.2 Hierarchy of visual attention

Use a consistent hierarchy:

1. The current essential content.
2. The current primary interaction.
3. One optional hint, where appropriate.
4. Ambient environmental details.

The room should not look like a game HUD covered in icons.

## 9.3 Motion

Prioritize motion that communicates meaning:
- Opening or closing a physical object.
- Entering or leaving a content panel.
- Turning a book page.
- A selected interface opening.
- A meaningful character reaction.
- A restrained environmental response.

Avoid adding animation solely to prove that an element is interactive.

## 9.4 Motion accessibility

- Avoid unnecessary camera movement.
- Keep important transitions short and interruptible where practical.
- Respect the existing effects toggle if the project has one.
- Do not make fast flashing or strong camera shake part of the experience.
- Ensure essential information is available without motion.

## 9.5 Lighting and effects

The existing 3D scene and lighting are part of the project's identity. Do not replace them wholesale without evidence that the current approach cannot support the intended experience.

When making changes, test performance and appearance in the actual browser. Do not assume that a visually attractive Blender effect will translate identically to the web renderer.

---

# 10. TECHNICAL AND IMPLEMENTATION CONSTRAINTS

## 10.1 Preserve the existing project

The current website already has a 3D studio scene and some interaction/UI foundations.

**Do not start by rebuilding the website from scratch.**

First inspect the current project, identify existing interaction systems and understand how the scene, UI, assets and state are connected.

Preserve working components wherever possible. Extend or refactor only where it is necessary to implement the approved experience.

The current HTML may contain embedded 3D assets or large encoded data. Do not accidentally remove, corrupt, duplicate or unnecessarily re-encode these assets during edits.

## 10.2 Audit before modifying

Before making changes:

1. Inspect the supplied/current project files.
2. Identify the main entry point and rendering framework.
3. Identify the 3D scene loading and interaction code.
4. Locate existing object IDs and click handlers.
5. Locate existing notebook, computer, book, tablet, pinboard, card box, drawer, contact and navigation interfaces.
6. Identify current sound and effects toggles and day/night controls.
7. Record what already works, what is incomplete and what is broken.
8. Provide a concise implementation plan based on the actual code.

Do not assume every feature mentioned in this specification is absent. Some may already exist in partial form.

## 10.3 Compatibility

Any changes should preserve existing functionality unless the change is explicitly approved.

In particular:
- Existing 3D assets and scene layout.
- Existing object positions and interaction targets.
- Existing navigation and panel-closing behavior.
- Existing sound and effects toggles.
- Existing day/night mood control.
- Existing responsive behavior, where implemented.
- Existing project data and artwork.

Do not move objects or replace visual assets just to simplify implementation unless necessary and discussed first.

## 10.4 Performance

The website is an interactive 3D experience. Performance is part of the design.

Prefer:
- Reusing existing scene objects and content.
- Loading optional heavy content only when needed.
- Avoiding unnecessary simultaneous animation loops.
- Keeping video and large image loading intentional.
- Avoiding expensive post-processing unless it provides a clear improvement.
- Avoiding full simulation of desktop applications.
- Testing the experience on a representative desktop browser and a smaller viewport.

Do not implement a complex visual effect before checking whether a simpler effect achieves the same result.

## 10.5 Graceful fallback

If a video, image, model or optional asset is missing, the site should fail gracefully. It should not break the main interface or prevent navigation.

Use clearly identified development placeholders only where needed. Never present invented placeholder content as finished portfolio work.

---

# 11. IMPLEMENTATION ROADMAP

Work in small, testable stages. Do not attempt the entire experience in one large change.

## Phase 0 — Audit and interaction inventory

**Goal:** Understand the current implementation before changing it.

Tasks:
1. Inspect the current project and its files.
2. Map the existing interactive objects and their behaviors.
3. List existing panels and navigation routes.
4. Identify duplicated content or conflicting interaction states.
5. Identify technical risks and missing assets.
6. Compare the current behavior against this specification.

**Deliverable:** A concise audit with:
- Existing functionality.
- Missing functionality.
- Broken or conflicting functionality.
- Recommended changes.
- Questions that genuinely block implementation.

**Review checkpoint:** Do not begin a major refactor before presenting the audit and a proposed implementation order.

## Phase 1 — Narrative map and navigation foundation

**Goal:** Make the experience coherent before adding more content.

Tasks:
1. Define the primary user journey.
2. Define direct routes to Selected Works, Process, Artist Information and Contact.
3. Define the return-to-studio behavior.
4. Define notebook navigation.
5. Ensure optional interactions do not block essential routes.
6. Remove conflicting prompts or redundant navigation if found.

**Acceptance criteria:**
- The visitor can reach the core portfolio without discovering secrets.
- The visitor can return to the studio from opened content.
- The notebook provides direct navigation.
- The main route is understandable without instructions from the developer.

**Review checkpoint:** Present the interaction map and verify the flow before implementing deeper content interactions.

## Phase 2 — Computer and canonical project content

**Goal:** Establish the computer as the reliable professional portfolio hub.

Tasks:
1. Audit the current computer interface.
2. Define a coherent desktop layout.
3. Implement or refine project folders.
4. Connect folders to canonical project records.
5. Implement or refine the Selected Works view.
6. Implement simplified Photoshop process views.
7. Implement simplified Blender process views.
8. Implement Chrome links and the current contact route.
9. Ensure panels can open and close predictably.

**Acceptance criteria:**
- Selected Works is easy to access.
- Project content is not duplicated across independent data structures.
- Process views are clearly connected to their relevant project.
- Photoshop and Blender communicate their purpose without requiring full application simulation.
- Contact links are real and clearly labeled.

**Review checkpoint:** Review one complete project journey before populating every project.

## Phase 3 — Notebook and milestone system

**Goal:** Make navigation and exploration progress understandable.

Tasks:
1. Define the initial milestone list from actual content.
2. Classify each milestone as essential or optional.
3. Define the event that counts as discovered or completed.
4. Implement milestone state updates.
5. Show an accurate total and current progress.
6. Link relevant milestones to their destinations.
7. Verify that opening the same project from different places does not duplicate progress.
8. Ensure incomplete optional milestones never block navigation.

**Acceptance criteria:**
- Progress totals are derived from actual milestone data.
- A click alone does not falsely imply completion when more meaningful viewing is required.
- The notebook is useful without becoming a compulsory checklist.
- Essential portfolio sections remain directly accessible.

**Review checkpoint:** Test progress updates and edge cases before proceeding.

## Phase 4 — Physical storytelling objects

**Goal:** Add the physical objects that enrich the portfolio and artist identity.

Recommended order:
1. Card box and profile information.
2. Pinboard career clusters.
3. One artbook with meaningful content.
4. Additional books if content justifies them.
5. Drawer and simple optional discoveries.

**Acceptance criteria:**
- Each object has a distinct role.
- The same artwork is not repeated without a reason.
- Content comes from real artist-provided material.
- Essential information is not hidden in optional interactions.

**Review checkpoint:** Review the purpose and content of each object before implementing its detailed motion.

## Phase 5 — Tablet video player

**Goal:** Add a simple video player using artist-provided content.

Tasks:
1. Implement a small selection of video choices.
2. Connect the choices to real approved assets.
3. Implement playback and close behavior.
4. Provide a sensible state when assets are not yet available.
5. Check loading, aspect ratio and playback behavior.

**Acceptance criteria:**
- The tablet plays video and does not become another complex interaction system.
- Video playback does not obstruct essential navigation.
- No invented content is presented as final.

**Review checkpoint:** Test with at least one real supplied video before considering the feature complete.

## Phase 6 — Optional cross-object secret

**Goal:** Add one meaningful multi-step discovery chain.

Tasks:
1. Agree on the secret's content and purpose.
2. Map the chain before coding.
3. Ensure every clue has a plausible relationship to the next step.
4. Add a worthwhile optional reward.
5. Add appropriate discovery tracking.
6. Test whether the chain is understandable without external instructions.

**Acceptance criteria:**
- The secret can be ignored without affecting the portfolio.
- The chain does not rely on pixel-perfect clicking.
- The reward is meaningful enough to justify the exploration.
- The notebook tracks it correctly if it is represented as a milestone.

**Review checkpoint:** Approve the puzzle map before implementation.

## Phase 7 — Duck character and animation

**Goal:** Integrate the artist's character after the core experience is stable.

This phase depends on the artist providing or creating the model and animation assets.

Tasks:
1. Confirm model format, rig and animation delivery format.
2. Integrate the duck in its intended location.
3. Implement the three primary idle behaviors.
4. Add a small number of context-sensitive reactions.
5. Test transitions and performance.
6. Ensure the character does not obscure important objects.

**Acceptance criteria:**
- The duck communicates a cute appearance with a tired, mature, irritable personality.
- The three primary idle behaviors are recognizable.
- Reactions are restrained and intentional.
- The duck remains optional and does not become the main navigation system.

**Review checkpoint:** Evaluate the character's tone and behavior with the actual model and animations.

## Phase 8 — Atmosphere, sound and interaction polish

**Goal:** Make the environment feel responsive and emotionally coherent.

Tasks may include:
- Lamp response.
- Coffee interaction and steam.
- Mouse and keyboard reactions.
- Plant sway.
- Radio and user-controlled music.
- Day/night mood.
- Book transition polish.
- Subtle interaction cues.
- Sound effects.
- Environmental animation refinement.

Do not implement every effect automatically. Prioritize those that improve the experience most.

**Acceptance criteria:**
- Essential navigation remains clear.
- Ambient motion does not distract from artwork.
- Sound can be muted.
- Effects can be reduced or disabled where supported.
- Performance remains acceptable.

**Review checkpoint:** Review the combined experience rather than approving each effect in isolation.

## Phase 9 — Final quality assurance

Test:
- The complete short professional journey.
- The complete optional discovery journey.
- Notebook milestone accuracy.
- Opening and closing all panels.
- Back-to-studio navigation.
- Mouse, keyboard and touch interactions where relevant.
- Sound and effects toggles.
- Day/night switching.
- Missing assets and video loading failures.
- Browser console errors.
- Performance during normal use.
- Visual overlap, clipping and unreadable content.

**Final acceptance criterion:** The site feels like a coherent interactive artist portfolio, not a collection of unrelated clickable objects.

---

# 12. TASK MANAGEMENT AND REVIEW PROTOCOL

Claude should work incrementally and preserve a review loop.

## 12.1 Before each phase

Provide:
- The phase objective.
- The relevant current implementation.
- The files or components likely to change.
- The proposed change.
- The main risks.
- The acceptance criteria.

## 12.2 After each phase

Provide:
- What changed.
- Which files changed.
- What works now.
- What remains incomplete.
- How the change was tested.
- Any known issues or trade-offs.
- What decision or approval is needed next.

Do not claim that a feature works unless it has been tested in the actual implementation or its limitation is clearly disclosed.

## 12.3 Keep changes small

Break work into small tasks with clear boundaries.

Avoid simultaneously rewriting the scene, replacing the navigation system, redesigning all UI panels and adding multiple new interactions.

Prefer completing and validating one coherent user journey before expanding to other objects.

## 12.4 Claude may suggest improvements

Claude is encouraged to identify better solutions for usability, performance, code structure and narrative clarity.

However:
- Suggestions must be distinguished from approved requirements.
- Do not silently change the narrative direction.
- Do not remove approved interactions without explanation.
- Do not add substantial new features merely because they are technically possible.
- If a suggestion changes scope or the intended personality of the project, present the trade-off and request approval before implementing it.

## 12.5 Handle uncertainty honestly

If a requirement cannot be implemented as written, explain:
1. What prevents it.
2. Whether the limitation is technical, asset-related or a design conflict.
3. The simplest viable alternative.
4. What changes in the user experience.

Do not invent missing artwork, biography, external links, videos or production assets.

---

# 13. DEFINITION OF DONE

The current project should not be considered complete merely because every object can be clicked.

The experience is ready for its next polish phase when:

- The room has a clear primary narrative.
- Visitors can understand where to begin.
- Selected Works is directly accessible.
- Process material is connected to relevant artwork.
- The artist's identity and career direction are easy to discover.
- Contact information is accessible without completing optional content.
- The notebook works as both navigation and milestone tracking.
- Milestones accurately reflect meaningful interactions.
- The tablet is a simple video player.
- Books and the pinboard provide complementary information.
- Optional secrets are genuinely optional.
- The duck's final asset work remains deferred until the artist is ready.
- Returning to the studio and moving between sections works reliably.
- The existing 3D scene and working features have been preserved.
- The implementation has been tested rather than assumed to work.

---

# 14. IMMEDIATE NEXT ACTION FOR CLAUDE

Do not implement all phases at once.

Start with **Phase 0 — Audit and interaction inventory**.

Inspect the existing project and report:

1. The current scene and UI architecture.
2. Which of the specified objects and interactions already exist.
3. Which interactions are working, incomplete, duplicated or broken.
4. How the current navigation and content state are managed.
5. The smallest changes needed to implement the narrative foundation.
6. Any genuinely blocking questions.
7. A proposed task breakdown for Phase 1 and Phase 2.

After the audit, wait for review before making major structural changes.

The first implementation objective is to make the existing studio feel coherent and easy to navigate—not to add more animation or rebuild the entire website.

---

# 15. FINAL DESIGN SUMMARY

The website should feel like entering an artist's personal studio, not opening a conventional portfolio template.

The computer is the professional center. The physical objects reveal process, history and personality. The notebook makes the experience navigable and tracks meaningful discoveries. The tablet plays videos only. The duck represents a cute-looking but tired, mature and irritable artist, with its final model and animation deferred until later. Optional cross-object secrets add depth without hiding essential information.

The intended balance is:

**Professional clarity + cozy atmosphere + personal storytelling + optional exploration.**

Every interaction should contribute to at least one of those goals. If an interaction adds complexity without helping the visitor understand the work, the artist or the studio, reconsider whether it belongs in the experience.
