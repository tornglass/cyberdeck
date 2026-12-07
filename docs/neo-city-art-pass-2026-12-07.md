# Neo City overnight art pass — 2026-12-07 (Central)

## 03:19–03:25 pass 1

**Production preserved.** Reconnected to VENGEANCE. The production checkout was and remained `8ff795392fdced1eb311fc4cddd395a01d631e85`, with clean tracked status. The existing loopback live state API on 17846 responded HTTP 200 before and after QA. Existing gateway listener 17849 was present. No production replacement, collector restart, microphone access, Android work, credential change or external service change. Private Tailscale URL not revalidated in this pass.

### Source and hardware-tested candidate

- Prior branch commits `673641e` (material maps, façades, lighting, rail) and `7a4c00f` (atmosphere).
- `f08f51f`: common 154-unit block/road lattice, actual sidewalk and road marking shader, rail route moved outside district cores with sampled building clearance, reflection limited to road puddles with guarded Reflector shader injection, light pools and street details.
- `cad7654`: correct undefined negative-base GLSL pow in sky.
- `066b201`: district-specific camera composition and portrait scaling, original animated Amika texture identity retained, softer color treatment and subtle shader scanlines, profile-specific bloom. No voice behavior or mic changes.

Built the isolated detached worktree at `C:\Users\13474\TORNGLASS-Cyberdeck-neo-qa-20261207-0319` on VENGEANCE, pinned to `066b2013a645144ad9fdea91d870e4415a66f307`. Reused the existing node_modules with a junction and esbuild. Bundle succeeded (1,491,829 bytes). Existing live API + three original avatar assets were served through a temporary read-only localhost QA proxy on 17857; no duplicate collector. The QA script is `qa-neo-overnight.py` in this worktree. Proxy is shut down (listener count 0). Do not start an old qa-*-world collector. 

**Hardware QA passed:** Edge / ANGLE AMD Radeon RX 9070 XT Direct3D11, software rasterizer disabled and actual GPU renderer read from existing canvas. Desktop 1440×900, High/Cinema, overview + flight + live Atlas qBittorrent search; mobile emulated 932×430, DPR3, touch Eco 15 FPS cap, landscape + portrait resize, live Atlas search. Both zero page/console errors; reflection shader anchor matched; 6 districts, 6 landmarks, 618 decorative buildings, original Amika idle/talk atlases loaded, voicePlaying false, 393 live monitor rows at test time. These are render/functional tests, not real-device measurements or measured sustained FPS. Original debug triangles counter was unreliable (last postprocess pass only).

Screenshots locally saved: `neo-desktop.png`, `neo-flight.png`, `neo-mobile.png`, `neo-portrait.png`. Actual visual inspection of desktop and landscape mobile completed. The candidate is functional but **art-direction gate not satisfied**: repeating thin skyline towers, twilight-bright sky and dark star speckling, large empty grid-like foreground and overly saturated trees. Do not deploy this revision merely because functional QA passed. Desktop test precheck CPU 56%, RAM 73%, GPU telemetry 0%; mobile screenshot showed transient host CPU 91%, RAM 75%. Final quick state CPU 70%, RAM 74%. Avoid additional heavy render tests while resources constrained. The telemetry GPU percentage is not proof of lack of hardware acceleration; WebGL renderer explicitly confirmed physical GPU.

### Follow-up improvements saved after QA (NOT yet runtime-tested)

- `82090ce`: targeted low-rise front infill while preserving central sightline, civic pedestrian promenade, less bright road markings, more varied clustered skyline heights, smaller subdued trees, road reflection excluded from pedestrian plaza.
- `09eaebf`: align distant fog to city palette, retire unused hidden wireframe skyline/road/fabric allocations and the inappropriate dark star field; count whole-frame renderer stats.
- `af325f2`: darken twilight-bright horizon to nocturnal urban glow.
- Latest source to test is `af325f2925d821522de45537d51c6eeb3df1ca16` (or newer code commits after this log). No claim of build or runtime success for these follow-up commits.

### Next pass

1. Recheck VENGEANCE CPU/RAM/GPU headroom and live API; use a new detached worktree/pinned commit and existing local modules. No software WebGL. Run desktop and mobile sequentially with a resource check before each and abort/defer if host constrained. Keep test proxy read-only and close it after test.
2. Inspect actual new overview, street/flight and mobile/portrait screenshots; compare to earlier shots. Prioritize credible layered façades, intentional architectural forms, wet street material, clear district silhouettes and Amika. Avoid fake monitor states.
3. The original approved city concept is the design goal; do not equate improved shader output with matching it. Defer production deployment until candidate meets both visual and functional gates; only then with rollback copy, private Tailscale endpoint verification and read-only protections.

No interim user notification requested. Save findings here for consolidated morning report.
