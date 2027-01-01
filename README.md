# BIOVERSE 4.1 — The Living Atlas

**Designed & Developed by Shubham Sanjay Shewalkar**

**[Open BIOVERSE 4.1](https://bioverse-41.vercel.app/)** · [Anatomy Atlas](https://bioverse-41.vercel.app/#atlas) · [Simulation Lab](https://bioverse-41.vercel.app/#lab) · [Guided learning](https://bioverse-41.vercel.app/#learn)

Local-first educational anatomy and physiology. This public source edition runs as a static site on Vercel Hobby, without an account or a hosted backend. Visualization and self-study only: no diagnostic, therapeutic or clinical use. The illustrative simulations and assessments are not validated medical instruments.

## Screenshots

![Desktop cardiovascular simulation with 3D circulation, cardiac phase controls, and an ECG timeline](https://github.com/shubhamshewalkar14-cpu/BIOVERSE/releases/download/v4.1.0/cardiovascular-lab.jpg)

[View the mobile learning progress screenshot](https://github.com/shubhamshewalkar14-cpu/BIOVERSE/releases/download/v4.1.0/learning-progress-mobile.jpg). These screenshots were captured from the public 4.1 build using example local state.

## Explore

- Gallery, original male and female specimens and a detailed male Atlas built directly from BodyParts3D. Select, search, isolate, clip, bookmark or compare; explore six independently loaded layers. 1,648 selectable groups represent 2,214 source objects, **not** 1,648 distinct complete organs.
- Eight organ monographs with ten interactive reference views, Journey Within, Beyond the Visible and Disease Lab. Anatomy varies by source and specimen.
- Six guided pathways with 18 lessons, 54 guided stops and 54 checks. The practical assesses **36** curated targets, not the entire catalog. Nervous-system exercises use central structures; respiratory exercises use airways.
- Six physiological simulations, joint exploration, guided local BioGuide answers, revision scheduling, adaptive practice, private local progress and JSON backup/restore. AI and accounts are not required. Use this edition's own backups; other catalogs have different identifiers.

**Coverage matters.** The detailed Atlas lacks some superficial facial anatomy and continuous lung surfaces. Use the original body or lung monograph for lung shape. Four heart targets represent blood spaces. The 97-part brain is regional. The stomach view shows an external surface and neighbours, not mucosal dissection. Kidney papilla labels conflict with publisher notes and should not be taught as confirmed. Display colors and groupings are interpretive; the fitted female body is not a scan of a single individual.

## Architecture

`src/components/` contains the gallery, Atlas, laboratory, guidance and study views. React and Zustand manage views and browser-local learning state. Three.js and React Three Fiber load the audited GLBs from the same origin, independently by anatomical layer. The production Vite build ships hashed JavaScript and a separately verified inventory of anatomical files and notices. The optional FastAPI service is outside the static build; it is not needed for the curated BioGuide, lessons, examinations or local learning.

See [production readiness](PRODUCTION_READINESS.md), [deployment and rollback](DEPLOYMENT_GUIDE.md), and [test evidence](RELEASE.md) for the local release preflight. For hosted verification, see the [first production run](https://github.com/shubhamshewalkar14-cpu/BIOVERSE/actions/runs/52975052890) and [second production run](https://github.com/shubhamshewalkar14-cpu/BIOVERSE/actions/runs/52975867438). Both passed all 30 browser tests against the deployed release. [Stable release v4.1.0](https://github.com/shubhamshewalkar14-cpu/BIOVERSE/releases/tag/v4.1.0) pins the verified application revision. The site's [anatomical credits](https://bioverse-41.vercel.app/anatomy-credits.txt) accompany its published models.

## Run locally

Use current Node 22.12+ or 24 with npm (verified on Node 24.12.0). From this directory:

~~~sh
npm ci
npm run dev
~~~

Open http://127.0.0.1:5181/ in a WebGL2 browser. The atlas is at /#atlas; /#learn, /#learn/progress, /#exam and /#lab/nervous are direct entry points. Leave VITE_API_BASE_URL unset for static-only operation. Browser storage is per origin; clearing site data erases unsaved progress. The frontend uses React, TypeScript, Zustand, Three.js, React Three Fiber, Meshopt and Vite. No separate model download is needed to use the included edition.

## Verify

~~~sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
node scripts/test-staging.mjs
node scripts/check-static.mjs --browser
node scripts/check-routes.mjs
npm audit
python scripts/check-history.py
python scripts/scan-secrets.py
~~~

Use a full Git clone for the history checks. Install Gitleaks separately and place it on PATH or set GITLEAKS_BINARY. The scanner reports status, not secrets. The local build checks the exact approved input tree and generated output. The deployment command has a separate owner approval gate; a successful local build does not authorize another deployment. See [release notes](RELEASE.md).

Optional Python backend: use an isolated environment with Python 3.11–3.14 (local verification: 3.14.11). Example PowerShell:

~~~powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt pip-audit
python -m pip check
pip-audit --local
# Test only: supply an isolated, disposable Redis database for the live integration cases.
$env:BIOVERSE_TEST_REDIS_URL='redis://127.0.0.1:6379/15'
Push-Location backend
python -m pytest tests -q
Pop-Location
node scripts/check-csp.mjs
$env:BIOVERSE_CORS_ORIGINS='http://127.0.0.1:5181'
python -m uvicorn app.main:app --app-dir backend --no-proxy-headers --host 127.0.0.1 --port 8000
~~~

The CSP check uses separate loopback ports and a local same-origin test proxy, not a hosted service. For local API development only, point the Vite development process at http://127.0.0.1:8000 using VITE_API_BASE_URL. No provider key belongs in a Vite variable. No cloud account is needed for the static application.

## Rights and reproducibility

The [MIT License](LICENSE.txt) applies only to the original BIOVERSE application source code that Shubham Sanjay Shewalkar has the right to license. It does not apply to third-party anatomical models, catalogs, source datasets, fonts, dependencies or other third-party materials. Those materials keep their own terms, copyrights, attribution and redistribution conditions. Preserve source notices and changes when reusing the data. See [anatomical credits](public/anatomy-credits.txt), [package attribution](public/open-anatomy-ATTRIBUTION.md.txt), [model terms](public/open-anatomy-LICENSE-MODELS.md.txt), [software and font notices](public/third-party.txt), [model lineage](public/model-sources.json) and [per-object crosswalk](public/body-sources.json). The latter maps each detailed ID to one or more rows: element ID, SHA-256 of the uncompressed OBJ, concept ID, representation ID, original English label.

To reproduce rather than simply run the models:

1. Use [DBCLS](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/) to obtain isa_BP3D_4.0_obj_99.zip, isa_element_parts.txt and partof_element_parts.txt. [Input hashes](scripts/source-hashes.json) pin the reviewed bytes even if LATEST changes. Do not silently substitute another version.
2. In the same **external** input folder place the seven original HRA GLBs from the versioned links in the credits, retaining their CDN filenames. Install the locked npm dependencies for the two prebuilt package bodies. The check verifies package outputs, not every upstream fitting step.
3. With Python 3.11, NumPy 1.26.4 and the Node gltfpack 1.3.0 CLI installed in separate tooling environments, run `python scripts/check-sources.py INPUT_FOLDER ABSOLUTE_PATH_TO_GLTFPACK_CLI_JS`. This builds into temporary storage, compares all 19 GLBs and checks both catalog files and the object map. No download or automatic approval occurs.
4. The [builder](scripts/bodyparts.py) converts millimetres/Z-up, filters unnamed, hair and a duplicated hyoid object, combines named parts including liver segments, assigns display layers and compresses named meshes. Reduction targets are 48% for the detailed body and 17% for overview layers, not guaranteed per-part ratios. Focused views use full selected source topology before quantization. Re-review changes rather than regenerating the allowlist automatically.
