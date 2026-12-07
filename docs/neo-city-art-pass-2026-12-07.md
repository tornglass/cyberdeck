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

## 04:24 follow-up pass

Reconnected to VENGEANCE and verified the production checkout `8ff795392fdced1eb311fc4cddd395a01d631e85` (tracked status clean), live loopback state API HTTP 200, and no listener on QA port 17857. GitHub comparison initially showed nine commits ahead, zero behind production. Created isolated detached worktree `C:\Users\13474\TORNGLASS-Cyberdeck-neo-qa-20261207-0424` at `7a4c6a6104f95118a34c2bb32161e75224afe473`, with existing node_modules junction. Esbuild passed, bundle 1,486,023 bytes.

**Runtime QA deferred by resource guard.** Added a fresh resource check before each browser profile to the local QA script, using the maximum of system and host CPU telemetry, RAM and GPU checks. Initial test precheck 46% CPU / 73% RAM / reported 0% GPU; before launching the desktop rendering context, system CPU reached 80% (configured conservative guard). The script exited and closed its temporary QA server. No new screenshots, desktop/mobile browser result or visual approval for the newer code. Do not treat previous successful GPU QA for `066b201` as verification of this revision. No further rendering attempted this pass.

### Additional source improvements

- `9fe5945b6d3925e1b9bac603b858d931453a0139`: compact six-row façades for short buildings; smaller curved façade maps appropriate to five-storey bands; street-facing podiums and faceted mechanical penthouses for skyline variation; three differentiated service-building silhouettes; individually mapped live service status strips. Batched train windows and shared their materials. Texture sizing reduces estimated uncompressed base-level RGBA texture allocation by approximately 12.75 MiB (calculation from canvas dimensions, not measured runtime GPU memory); four sets of ten individual window meshes become four instanced meshes, up to 36 fewer window draw submissions per main render before culling.
- `d04642e7b042ab509d08707010a3f6029bd1e6c5`: remove hidden legacy wire/fill district and satellite geometry and hidden status rings, while retaining actual status lamp updates, labels, detail panels, existing hit targets and beacon behavior. No change to telemetry acquisition, voice, or the existing AmikaV4 assets.

**Static validation passed on VENGEANCE:** advanced only the isolated 04:24 worktree to `d04642e` after fetch and checked tracked status; both edited JavaScript modules passed `node --check`; esbuild bundle completed in 117 ms (1,475,917 bytes). These checks do not prove shaders or visual output are correct. The original QA proxy script in this worktree now includes a per-profile resource guard; if a future run copies it to a fresh worktree, retain that guard. Before build CPU/RAM 78%/72%; after build production state API HTTP 200, CPU/RAM 72%/72%, production SHA unchanged, tracked status clean, QA listener count zero.

**Next pass:** hardware and actual visual QA of latest candidate remain mandatory. Use the latest candidate source including both commits, test only if resources permit, and inspect both overview and close architectural compositions and emulated phone Eco screenshots. Confirm service lamp status remains correctly tied to real data and the compact façades improve rather than flatten the scene. Keep production at the last verified version until both visual and functional gates pass; private Tailscale URL and read-only production checks remain outstanding for a candidate deployment. No Android, microphone, external services, credentials, production writes, duplicate collector or reboot. No approval requested.


## 04:54 follow-up pass

**Hardware QA passed for `d04642e7b042ab509d08707010a3f6029bd1e6c5`.** VENGEANCE connected; production remained `8ff795392fdced1eb311fc4cddd395a01d631e85` with no tracked modifications, live loopback API HTTP 200. The candidate was tested in the existing isolated 04:24 worktree using the read-only QA proxy and unchanged resource guard. Desktop launch guard CPU 60% / RAM 72% / reported GPU 0%; mobile guard 69% / 73% / 0%. Both browser contexts explicitly reported Edge/ANGLE AMD Radeon RX 9070 XT Direct3D11 (software rasterizer disabled). Desktop High/Cinema at 1440×900 and simulated landscape phone Eco at 932×430, DPR3 with portrait resize passed; 6 landmarks, 494 decorative buildings, original animated Amika idle/talk atlases, live telemetry and 393 monitor rows, working live Atlas qBittorrent search, no JS/console errors, reflection shader anchor matched, voicePlaying false. QA exited 0 in 28.17s and listener count returned to zero. Frame targets are configuration, not measured sustained FPS. Desktop overview, flythrough and landscape mobile screenshots actually inspected; portrait screenshot captured but not visually inspected. Screenshots are in the 04:24 worktree.

**Art-direction gate remains pending.** New skyline is more varied and night palette is improved, but the overview still reads like a game map, with repetitive bright distant road markings, a flat transparent cone around Amika, distracting floating overhead rings, and extreme bloom on Hermes's massive emissive facade strips in the flight close-up. This is not yet the approved photorealistic concept. Production was not deployed or modified.

### Additional candidate source changes, based on screenshot inspection

- `0a912117291992ae65a932b2570d2c12577e9ff9`: replace solid glowing facade columns with narrow luminous strips in metallic housings, reduce decorative neon intensity while preserving live indicator color, use compact entrance facade maps, attenuate distant grid markings and subpixel road lines, align irregular asphalt puddle pattern between ground and reflection shaders, replace floating overhead hoops with twelve segmented physical pavilion emitter housings.
- `693fcc621e5d98377300bddd916cfa26332d96ed`: change hard-edged double-sided hologram cone to a view-angle feathered additive volume with height fade; retain original Amika sprite, idle/talk atlases and all audio behavior.

**Static build passed on VENGEANCE** for both source edits. Existing isolated worktree checked out the exact new revision `693fcc6`, both changed JS modules passed node --check, esbuild completed in 87 ms (1,477,117 bytes). Latest pre-build state: CPU 60% / host CPU 63% / RAM 71%, API HTTP 200, zero QA listeners. New shaders and visuals remain runtime-unverified. Prior passing screenshots are for `d04642e`, not the new commit. No production deployment, microphone, Android, external service or credentials change. The next pass should test the latest built revision with the existing guard, retain earlier screenshots for comparison, inspect desktop overview/flight and both phone orientations, and withhold deployment unless visual and hardware gates are satisfied. Private Tailscale and production read-only protection verification are still required if deploying.


## 05:04 follow-up pass

VENGEANCE reconnected. GitHub `neo-city-art-pass` initially differed from `693fcc6` only by the previous log commit `966cf59`; deployed branch and local production remained `8ff795392fdced1eb311fc4cddd395a01d631e85`. Used the existing detached 04:24 worktree and guarded QA proxy. Previous screenshots preserved as `neo-d04642e-{desktop,flight,mobile,portrait}.png`.

**Partial hardware QA for `693fcc621e5d98377300bddd916cfa26332d96ed`: desktop passed.** Preflight CPU/RAM/GPU 60/71/0%; desktop guard 73/72/0%. Edge explicitly reported ANGLE AMD Radeon RX 9070 XT Direct3D11 with software rasterizer disabled. High/Cinema 1440×900 overview, flythrough and live Atlas search passed; 6 landmarks, 494 decorative buildings, 393 live monitor rows, animated original Amika atlases, reflection shader patch ready, voicePlaying false, zero JS/console errors. Mobile guard reached CPU 86% / RAM 72% / reported GPU 0%; QA exited 1 intentionally before mobile context, after 22.51s. No new phone/portrait captures; those files remain the earlier revision. The desktop overview screenshot was actually inspected; new flythrough capture exists but was not visually inspected. Less intense facade illumination and cleaner projection are evident, but composition remains too map-like: bright circular overlays, long floating warning beacons, and a sparse foreground promenade. Art gate remains pending. No repeat rendering after guard tripped.

**Follow-up source revisions (static validation only):**

- `99e7ec5b7aa79389bec29b9ddee5f27fcca3ed38`: replace overlapping district wire rings/translucent pedestal with one restrained boundary, shorten and narrow warning beacons while retaining telemetry-driven status colors, and consolidate three overlapping route visuals into a single subdued line. Preserve real event/transfer pulse curves, labels and interaction targets.
- `3acd1dcd8f46e4191fb62c23ff78d55d304c727b`: tapered bark trunks, asymmetric muted foliage, rounded stone/soil planters and benches along the edges of the central civic promenade. Batched instances and shared materials; preserve unobstructed central sightline. No changes to Amika source assets, voice, telemetry collection, or API.

Production check after QA: exact production SHA unchanged, tracked status clean, live API HTTP 200, CPU 61% / host CPU 59% / RAM 71%, QA listeners 0. Guarded lightweight static build then advanced only the isolated candidate worktree to `3acd1dc`; both changed modules passed `node --check` and esbuild completed in 87 ms (1,477,987 bytes), process exit 0. **Latest candidate runtime validation pending**, including desktop and simulated phone Eco and actual new screenshot review. Preserve screenshot evidence by revision before the next QA. Private Tailscale and read-only production verification still outstanding for any deployment. No production modification, duplicate collector, microphone activation, Android work, credential changes or restart. 
