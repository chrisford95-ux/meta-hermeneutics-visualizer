# Comparative Hermeneutics Workbench (`v0.2.1`)

**A 3D visual cartography studio for comparing *how* different readers interpret the same text—and *how much* their methods flex when the text changes genre.**

When two interpreters read the same verse, constitutional clause, or poem and arrive at opposite conclusions, the disagreement is rarely just about facts or personal opinion. It is usually a clash of **hermeneutics**—the underlying rules, assumptions, and reading habits each person brings to the page.

The **Comparative Hermeneutics Workbench** maps those interpretive stances across **three complementary 3D geometries** (`V1`, `V2`, and `V3`), tracks how readers shift between two contrasting passages (`P1 → P2`), and pairs fast **LLM-assisted drafting** with strict **human primary-text auditing**. It runs as a zero-build static web application directly in the browser via GitHub Pages.

> **Live App:** `https://chrisford95-ux.github.io/<meta-hermeneutics-visualizer>/`

---

## 1. Plain-English ↔ Hermeneutics Bridge

You do not need a seminary or law degree to navigate the 3D space, nor do you have to sacrifice scholarly precision to read the charts. Every technical label in the workbench maps to a straightforward everyday question:

| Hermeneutic Term | Plain-English Translation | Concrete Example |
| :--- | :--- | :--- |
| **Hermeneutics** | The "operating system" someone uses to extract meaning from a text. | Reading a fable for a moral lesson vs. reading a contract for binding legal obligations. |
| **Textual Crux** | A specific difficult, ambiguous, or contested passage that forces a reader to show their hand. | Jacob disguising himself to take Esau's blessing (Gen 27:19) or the open-ended phrase "due process" (14th Amendment). |
| **Univocal vs. Polysemic** *(Referential Multiplicity)* | Does the passage carry **one** intended meaning, or **several** valid layers at once? | Reading a poem as one vivid historical memory vs. reading it simultaneously as history, prophecy, and spiritual allegory. |
| **Linguistic Mode** *(Wooden vs. Rhetorical)* | Does the reader take words flatly at face value, or fluently decode metaphor, irony, and hyperbole? | Taking "smoke rose from God's nostrils" (Ps 18) as literal anatomy vs. recognizing standard ancient storm poetry. |
| **Divine Accommodation** | The classic theological view that Scripture adapts lofty truths to everyday human language, like an adult speaking simply to a child. | John Calvin treating bodily descriptions of God as poetic figures without abandoning a single historical meaning. |
| **Intratextual vs. Intertextual** *(Boundary Permeability)* | Should the text be explained mainly by **itself** and its own tradition, or freely cross-examined using **outside** fields? | Explaining a verse solely via other verses (*Sola Scriptura*) vs. bringing in archaeology, psychology, or Aristotelian philosophy. |
| **Behind / Inside / In Front of the Text** *(Locus of Meaning)* | **Where** does meaning primarily live: the original author/history (*Behind*), the wording and literary craft (*Inside*), or the modern community's encounter (*In Front*)? | Excavating 1791 dictionaries (*Behind*) vs. analyzing literary wordplay (*Inside*) vs. applying principles to modern ethics (*In Front*). |
| **Suspicion vs. Trust** *(Hermeneutic Stance)* | Does the reader approach the text as a trustworthy guide to be retrieved, or as an artifact whose hidden biases and power structures must be exposed? | Confessional preaching (*Trust*) vs. ideology critique interrogating whose interests a legal doctrine serves (*Suspicion*). |
| **Passage Shift Elasticity ($\Vert{}\Delta\mathbf{v}\Vert{}$)** | How far an interpreter has to stretch or switch gears when moving from Passage 1 (`P1`) to Passage 2 (`P2`). | A plain-sense reader barely moving between two moral stories, then leaping sharply when confronted with a nocturnal vision. |

---

## 2. How the Three 3D Models Work Together

All three visualizations run on **two reusable mathematical engines**—a symmetric **3-Cube** ($[-1, 1]^3$) and a **Barycentric Triangular Prism** ($\Delta^2 \times [-1, 1]$). Rather than hunting for one "master graph," the workbench is designed to expose **cross-model friction**: cases where two thinkers look like twins in one geometry and opposites in another.

### Model V1: Cognitive-Epistemic PCA *(3-Cube — Who is the reader?)*
Maps the reader's overarching worldview and cognitive posture:
1. **`c1` Devotional / Transcendent Alignment:** Materialist Exclusion (`-1.0`) ↔ Transcendent Alignment (`+1.0`).
2. **`c2` Linguistic / Cognitive Mode:** Wooden Surface Reading (`-1.0`) ↔ Rhetorical & Symbolic Fluency (`+1.0`).
3. **`c3` Epistemic Fallibilism:** Dogmatic Closure (`-1.0`) ↔ Radical Fallibilism / Open Revision (`+1.0`).

* **Secular Text Mode (`v1: null`):** For legal, literary, or philosophical studies where transcendent alignment does not apply, readers can set `"v1": null`. The workbench automatically marks `V1` as `N/A` rather than forcing artificial scores.

### Model V2: Method-Boundary Cube *(3-Cube — What rules govern the reading?)*
Maps the exegetical rules operating on the passage:
1. **`a1` Normative Claim:** Polemical Suspicion (`-1.0`) ↔ Binding Sovereign Authority (`+1.0`).
2. **`a2` Referential Multiplicity:** Single Intended Sense (`-1.0`) ↔ Multi-Level / Overriding Polysemy (`+1.0`).
3. **`a3` Boundary Permeability:** Closed Intratextuality (`-1.0`) ↔ Unbounded Intertextuality (`+1.0`).

* **Why `V1.c2` and `V2.a2` are separated:** Classical and Renaissance interpreters frequently decoded vivid poetic metaphor (high `V1.c2`) while still insisting on *one* single intended historical meaning (negative `V2.a2`). Keeping linguistic fluency separate from referential multiplicity prevents false polysemy spikes on poetic genres.
* **Optional `register_mode` Badge:** Every passage can carry a non-spatial categorical tag (`wooden_surface`, `plain_rhetorical`, `typological_dual`, `midrashic_polysemy`, `allegorical_override`, or `indeterminate_play`) so secular studies with `v1: null` still distinguish wooden literalism from rhetorical plain sense at a glance.

### Model V3: Locus–Stance Prism *(Triangular Prism — Where does meaning live?)*
Crosses a 2D horizontal triangle (three weights that always sum to **100% / `1.00`**) with a vertical polarity axis:
* **Horizontal Simplex (`pB + pI + pF = 1.00`):** `Behind the Text` (origins/author) + `Inside the Text` (structure/grammar) + `In Front of the Text` (reader/community).
* **Vertical Axis (`s`):** Active Suspicion / Resistance (`-1.0`) ↔ Confessional Trust / Retrieval (`+1.0`).

### Passage-Indexed Shift Vectors (`P1 → P2`)
Static dots flatten an interpreter into a stereotype. By scoring the same readers across **two contrasting textual cruxes** (capped at 2 passages for visual clarity), each reader becomes a directional arrow ($\Delta\mathbf{v} = \mathbf{v}_{P_2} - \mathbf{v}_{P_1}$). Scrubbing the **Passage Vector Morph** slider reveals:
* **Method-Invariant Readers:** Short arrows—their framework absorbs both genres without changing gears.
* **Genre-Elastic Readers:** Long arrows—a shift in genre (e.g., human ethics → cosmic theophany, or 1st Amendment speech → 14th Amendment due process) forces a measurable methodological pivot.
* **Convergence & Divergence:** Whether two thinkers who collide on `P1` unexpectedly land next to each other on `P2`.

---

## 3. Epistemic Honesty: Canonical Benchmarks vs. Exploratory Readings

This tool works best with **well-documented, canonical interpreters and established schools**—thinkers like John Calvin, Rashi, Augustine, Maimonides, or Hans Frei who left explicit methodological writings and have been cross-examined by centuries of secondary scholarship.

When you score a **novel, personal, or newly coined stance**, neither you nor an LLM has centuries of critical debate to triangulate against; the placement is a first-pass collaborative hypothesis. The workbench encodes that epistemic gap directly into the 3D geometry:

| Provenance Tier | Criteria | Uncertainty (`u`) | 3D Visual Cue | Analytical Role |
| :--- | :--- | :---: | :--- | :--- |
| **`canonical`** | Extensively studied historical exegete or classic school with deep primary and secondary literature. | `0.03 – 0.15` | Crisp, solid sphere | **Reference Benchmark:** Anchors the coordinate space. |
| **`reconstructed`** | Documented composite movement or scholarly school synthesized across multiple figures. | `0.12 – 0.25` | Solid sphere + amber reference ring | **Comparative Cluster:** Maps broader historical currents. |
| **`exploratory`** | Novel, personal, or first-time stance synthesized by the user and LLM. | **`0.25 – 0.45`** *(0.25 floor enforced)* | Translucent sphere + soft purple uncertainty halo | **Working Hypothesis:** Prevents false equivalence with canonical masters. |

> **The Relative-Anchoring Rule:** Never plot an `exploratory` reading by itself. Always include **2 to 3 `canonical` benchmark readers** on the exact same passage so the novel stance is calibrated *relatively* (*"sits closer to Frei than Calvin on multiplicity, with wider intertextual borders"*) rather than treated as an absolute numeric measurement.

---

## 4. Recommended Workflow

The workbench uses a zero-API-key **Prompt Bridge** so it works seamlessly with any frontier LLM while keeping human scholarly judgment in control:

1. **Explore a Built-In Preset First:** Start with **Genesis (Gen 27 → Gen 32)** or **U.S. Constitution (1st → 14th Amend.)**. Toggle across `V1`, `V2`, and `V3`, click **Top-Down Ternary** in `V3`, and press **Replay Shift** to build intuition for the axes and color-coded Visual Key.
2. **Choose Concrete Textual Cruxes:** Never score an interpreter on "the whole Bible" or "the Constitution" in the abstract. Pick 1 or 2 sharp cruxes (`P1`, optional `P2`) where interpretive tension actually surfaces.
3. **Generate an Evidence-First Prompt (`LLM Prompt Bridge`):** Enter your study title, domain, passages, and readers (with provenance tags). Check **Secular Text Mode** if `V1` does not apply. The generated prompt locks the LLM into the exact 5-point anchored rubrics and forces it to write concrete `evidence` and `axis_rationale` strings *before* outputting numbers—setting `"human_audited": false` automatically.
4. **Run the Pre-Flight Gate (`Import JSON`):** Paste the LLM's output (or upload a `.json` file). `js/validator.js` strips Markdown fences, auto-repairs common copy-paste issues (smart quotes, stray line breaks in strings, trailing commas, minor simplex rounding drift), enforces the `0.25` exploratory uncertainty floor, and blocks ungrounded or out-of-bounds payloads before rendering.
5. **Calibrate Against Primary Texts (`Audit Drawer`):** Open the right-docked **Audit Drawer** while keeping the 3D scene visible. Check every unaudited reader against the primary text, drag sliders live (V3 automatically preserves `pB + pI + pF = 1.00`), toggle **`Human Audited`**, and let `localStorage` autosave your work.
6. **Export a Portable Research Artifact (`Export JSON`):** Save the audited Schema v1.0 JSON file. Because every coordinate stays bound to its textual evidence, provenance tier, and audit status, the dataset remains reproducible and editable months later.

---

## 5. Limitations, Cautions & What This Tool Is *Not*

Used casually, 3D coordinates can create an illusion of mathematical objectivity. Keep five inherent ceilings in mind whenever interpreting a plot:

1. **Diagnostic Geometry, Not a Truth Meter:** Proximity measures *methodological kinship* across three chosen axes—never theological, legal, historical, or moral validity. A meticulous scholar and a careless polemicist can land on the exact same coordinate.
2. **Reductive for Close Reading (Not an Automated Theologian):** An academic theologian or jurist working inside the fine-grained logic of a single treatise will rightly find 3D coordinates reductive. The tool's strength is **distant reading and comparative cartography**—holding 10–30 thinkers, multiple genres, or two domains in view at once to surface macro-patterns and anomalies that warrant closer archival reading.
3. **Historiographical Stereotype Amplification:** Unaudited LLM scoring naturally gravitates toward modern textbook caricatures (*"Augustine the pure allegorist," "Calvin the rigid literalist"*) rather than the surprises inside primary commentaries. Without human primary-text auditing, systematic plotting risks graphing **modern clichés about history** rather than history itself.
4. **Axis Anachronism:** Categories like *Intratextual ↔ Intertextual* or *Behind / Inside / In Front* are modern analytical inventions. Pre-modern exegetes did not experience themselves as "allocating 70% weight In Front of the text"; cross-era comparison works only by translating native self-understandings onto a shared modern grid.
5. **Equifinality & Survival Bias:** Two thinkers can occupy identical coordinates—or trace identical shift vectors—for completely opposite historical motives (*equifinality*). Likewise, plotting famous canonical figures across centuries can create smooth visual curves that hide massive historical survival bias (omitting oral traditions, dissenting margins, and forgotten minor commentators).

**On Causality:** Mathematical trajectories map **what changed, how fast, and along which axis** (*the explanandum*). They do **not** prove *why* it changed (*the explanans*). Their value for historical causation is **anomaly detection**—pinpointing exact inflection points and unexpected outliers so archival historians know where to test institutional, technological, or political explanations.

---

## 6. Architecture & Local / GitHub Pages Setup

The application uses plain HTML, CSS, and native JavaScript ES modules with Three.js pinned via an HTML import map (`three@0.170.0`). No Node.js, bundler, or backend server is required.

```text
hermeneutics-workbench/
├── README.md           # Documentation, glossary, methodology, and roadmap
├── index.html          # App shell, modals, Audit Drawer markup, pinned Three.js import map
├── styles.css          # Dark-mode responsive layout, 3D overlays, and Audit Drawer styles
└── js/
    ├── presets.js      # Genesis & Constitution presets, 5-point rubrics, register_mode key, LLM Prompt Bridge
    ├── validator.js    # Self-healing JSON sanitizer, Pre-Flight gate, simplex normalizer, 3D math
    ├── scene3d.js      # Shared Three.js engine (3-Cube & Triangular Prism, arrows, halos, HTML labels)
    ├── audit.js        # Live Audit Drawer controller, simplex auto-balancer, localStorage autosave
    └── app.js          # Application state, Comparator HUD, Elasticity rankings, Import/Export wiring
```

### Deploying on GitHub Pages
1. Upload or commit all files to the `main` branch of a public GitHub repository.
2. Go to **Settings → Pages**, set **Source** to **Deploy from a branch** (`main`, `/ (root)`), and save.
3. Open `https://<username>.github.io/<repo-name>/` and verify the version badge (`v0.2.1`) in the top bar.

### Minimal Schema v1.0 Snapshot
```json
{
  "schema_version": "1.0",
  "project": "Study Title",
  "domain": "biblical_exegesis",
  "passages": [
    { "id": "P1", "label": "Passage 1 Crux" },
    { "id": "P2", "label": "Passage 2 Crux" }
  ],
  "readers": [
    {
      "id": "reader_id",
      "name": "Display Name",
      "school": "Interpretive School",
      "provenance": "canonical",
      "uncertainty": 0.08,
      "human_audited": true,
      "passages": {
        "P1": {
          "register_mode": "plain_rhetorical",
          "evidence": "Specific primary-text argument on P1.",
          "axis_rationale": "Brief justification linking evidence to coordinates.",
          "v1": [0.90, -0.15, -0.75],
          "v2": [0.95, -0.65, -0.60],
          "v3": [0.65, 0.25, 0.10, 0.90]
        }
      }
    }
  ]
}
```
*Note: `P2`, `register_mode`, and `models` label overrides are optional; `v1` may be set to `null` for secular texts.*

---

## 7. Possible Next Steps & Specialized Future Editions

The current workbench (`v0.2.1`) is a single-user visual analysis studio. Both near-term feature additions and more specialized future versions open distinct research and pedagogical possibilities:

### Near-Term Workbench Upgrades
* **Cross-Model Rank Reversal Alerts (Milestone 3):** Automatically scan pairwise distances across `V1`, `V2`, and `V3` to flag the sharpest reversals (e.g., two commentators sitting far apart on `V2` borders while collapsing together on `V3` locus).
* **60-Second Onboarding Spotlight Tour:** Dismissible first-launch walkthrough demonstrating a genre-elasticity pivot, a top-down ternary collapse, and a canonical-vs.-exploratory comparison.
* **Custom Axis & Domain Template Editor:** In-app UI to rename cube axes or prism vertices, edit 5-point anchors, and export custom-domain LLM prompts without touching code.
* **Live `register_mode` & Add/Delete Reader Controls:** Full CRUD editing inside the Audit Drawer for building studies from scratch.

### What a More Powerful or Specialized Version Could Unlock
* **Hybrid Digital Humanities ("Blended Reading") Pipeline:** Pair the workbench with corpus-scale text mining—using **topic modeling** and **citation networks** across hundreds of digitized commentaries or appellate opinions to surface forgotten bridge figures, **diachronic word embeddings** to guard against axis anachronism, and then feeding audited `(V2, V3)` coordinates back into the citation graph to convert unsigned citations into **signed methodological vectors** (distinguishing citation-as-endorsement from citation-as-refutation).
* **Multi-Rater Blind-Audit Research Studio:** Extend the single `human_audited` toggle into a collaborative inter-rater reliability (IRR) workspace where multiple scholars—or a human scholar and an LLM—score anonymized primary-text excerpts blindly before revealing divergence halos. High variance between raters directly flags ambiguous rubrics or genuine interpretive complexity.
* **Multi-Genre & Diachronic Trajectory Mode:** Lift the 2-passage cap into multi-node genre fingerprints (mapping one thinker across Narrative, Law, Poetry, and Apocalyptic) or animated historical timelines (watching a tradition drift century by century against external shocks like printing, confessionalization, or secularization).
* **Domain-Specialized Editions:**
  * *Constitutional & Statutory Jurisprudence Lab:* Pre-configured with secular `v1: null` defaults, precedent-link metadata, and Supreme Court opinion presets comparing textualism, original public meaning, purposivism, and critical legal theory.
  * *Literary Reception Atlas:* Mapping how critics across formalism, New Historicism, reader-response, and deconstruction diverge across contrasting chapters of a novel or poetic corpus.
  * *Seminar & Pedagogy Edition:* A classroom mode where students score a primary excerpt first, submit their JSON, and overlay their cohort's cluster against canonical benchmarks—turning vague classroom debates into explicit, evidence-anchored discussions.

---

## License & Attribution

Open for personal research, teaching, and comparative humanities experimentation. Built with native ES modules and [Three.js](https://threejs.org/).
