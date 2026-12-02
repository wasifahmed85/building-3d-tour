# Interactive 3D Office Tour

**Developed by Wasif Ahmed**

A third-person walkthrough of our 8th-floor office. You start at the office entrance gate
and walk an animated character through every department (silent, no audio).

- **Runtime:** Three.js only (WebGL, PBR, ACES tone mapping, GTAO ambient occlusion, bloom), Rapier3D character physics, GSAP UI animation, Vite.
- **3D assets:** furniture and fixtures are generated in code (`src/core/ProceduralModels.js`). Player avatar: `public/models/visitor.glb` with walk/run clips in `public/models/anims/`.
- **Floor plan:** traced from the supplied 8th-floor furniture layout (`public/blueprint-8th-floor.webp`).

**Live demo:** https://officetour3d.maktechlaravel.cloud/

## Screenshots

| | |
| --- | --- |
| ![Welcome screen](docs/screenshots/01-welcome.jpg)<br>**Welcome screen** | ![Floor overview](docs/screenshots/02-floor-overview.jpg)<br>**Floor overview** |
| ![Reception and virtual receptionist](docs/screenshots/03-reception.jpg)<br>**Reception with the virtual receptionist** | ![Departments menu](docs/screenshots/04-departments-menu.jpg)<br>**Departments menu** |
| ![Operations area](docs/screenshots/05-operations-area.jpg)<br>**Operations area** | ![Meeting room](docs/screenshots/06-meeting-room.jpg)<br>**Meeting room** |

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/ (static — host anywhere)
```

## Controls

| Key | Action |
| --- | --- |
| W A S D / arrows | Walk (camera-relative) |
| Mouse | Turn the camera (click to capture, or drag) |
| Shift | Run |
| E | Interact — doors, lift call button, lift panel, room info |
| Esc | Release mouse |
| M / O / T / F | Departments menu / Floor overview / Guided tour / Fullscreen |

Touch devices get a joystick, drag-to-look and an **E** button.

## Editing the layout

Everything on the 8th floor is driven by `src/config/officeLayout.js`
(room rectangles, walls, doors, labels, seat counts — in blueprint pixels).
`src/config/buildingConfig.js` holds the scale (`SCALE` m/px), storey height, core
(stair + lift) position, lift stops and the placeholder company name.

## Status / honest notes

- Early prototype: room positions follow the plan, but **dimensions are estimated** (no measured drawings). Re-fit via `SCALE`.
- The exterior is a **provisional design** until real building photos are supplied.
- Furniture is lightweight procedural Three.js geometry with PBR materials — clean, but not photoreal assets.
- Company name on the reception wall is a placeholder (`COMPANY_NAME_PLACEHOLDER`).

## Performance notes

- All shaders are compiled and textures uploaded behind the loading screen, so nothing compiles mid-walk.
- Graphics quality never changes automatically (that forced a full shader recompile — the cause of the old
  multi-second mouse freezes). Instead, dynamic resolution adjusts the render size to hold the frame rate.
- Static furniture is merged into one mesh per material; only ~100–200 draw calls per frame.


## MAKTECH receptionist, employees and knowledge base

- **Verified company data only** lives in `src/knowledge/` (`company.js`, `services.js`, `faq.js`, `roles.js`, `portfolio.js`, `locations.js`). The receptionist never answers from anywhere else; anything missing gets the fixed fallback pointing to info@maktechgroup.com.
- **Assistant engine** `src/assistant/` (text normalisation, EN/Bangla retriever, dialogue manager). Run its tests with `node tests/assistant.test.mjs`.
- **Receptionist** `src/npc/Receptionist.js` - greets once, turns to the visitor, lip-moves with the subtitle, guides along real paths (`src/navigation/NavGrid.js`, built from the Rapier colliders). Press **E** near her or use the chat button (**C**). Voice and microphone are off until the visitor switches them on.
- **Employees** `src/npc/EmployeeCrowd.js` + `SeatedPose.js` - seated rigged people at the real seats (role categories only, no names). Far ones are baked, near ones animate. Toggle in graphics settings ("Employees").
- **Portfolio**: add a project to `src/knowledge/portfolio.js` and set `approved: true`, `status: 'approved'` plus url, description and category. Unapproved entries are never shown.
- **To confirm with MAKTECH**: phone number (`company.js`, site says +880 1897-669234), headcount "180+", leadership names, which service teams sit in which room (`SERVICE_LOCATION` in `locations.js`).
- New avatar models/animations: `public/models/npc/`, `public/models/anims/` (MIT, models.codelove.in).

## Admin dashboard and visitor enquiries

- Start the backend: `npm run server` (port 8787; `npm run dev` proxies `/api` and `/admin` to it). After `npm run build` the same server also serves `dist/`.
- Open `http://localhost:8787/admin/`. Password: `ADMIN_PASSWORD` env var, else the generated `server/data/admin-password.txt`.
- **Employees tab**: add/edit people (name, title, department, role category, bio EN/BN, optional seat number) and tick *Published*. Only published, authorised people appear in the 3D office (press E on them). Nobody is shown by name unless you add them here.
- **Visitors tab**: enquiries sent from the receptionist chat (*Leave my details*), only after the visitor ticks consent. Change status, delete, or download CSV.
- Data lives in `server/data/*.json` (git-ignored). For public hosting put the server behind HTTPS and set a strong `ADMIN_PASSWORD`.
