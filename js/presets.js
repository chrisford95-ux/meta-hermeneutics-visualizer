export const APP_VERSION = 'v0.2.1';
export const EXPLORATORY_UNCERTAINTY_FLOOR = 0.25;
export const MAX_PASSAGES = 2;

export const AXIS_COLORS = {
  cube: ['#f97316', '#10b981', '#38bdf8'],
  prism: {
    pB: '#f59e0b',
    pI: '#10b981',
    pF: '#a855f7',
    s: '#38bdf8'
  }
};

export const PROVENANCE_TIERS = {
  canonical: {
    label: 'Canonical',
    defaultUncertainty: 0.08,
    min: 0.03,
    max: 0.15,
    criteria: 'Extensively studied historical exegete or classic school with primary works and broad secondary consensus (e.g., Rashi, Augustine, Calvin).'
  },
  reconstructed: {
    label: 'Reconstructed',
    defaultUncertainty: 0.18,
    min: 0.12,
    max: 0.25,
    criteria: 'Documented composite movement or scholarly school synthesized across multiple figures (e.g., Living Constitutionalism, Historical-Critical school).'
  },
  exploratory: {
    label: 'Exploratory',
    defaultUncertainty: 0.32,
    min: EXPLORATORY_UNCERTAINTY_FLOOR,
    max: 0.45,
    criteria: 'Novel, personal, or newly coined stance analyzed for the first time by the user and LLM. Enforces a 0.25 minimum uncertainty halo.'
  }
};

export const REGISTER_MODES = {
  wooden_surface: {
    label: 'Wooden Surface',
    color: '#94a3b8',
    desc: 'Flat literal decoding; treats idioms, poetic metaphor, or hyperbole as bare surface report.'
  },
  plain_rhetorical: {
    label: 'Plain Rhetorical',
    color: '#38bdf8',
    desc: 'Single intended meaning decoded through ordinary prose or genre-appropriate metaphor, hyperbole, and accommodation.'
  },
  typological_dual: {
    label: 'Typological Dual',
    color: '#34d399',
    desc: 'Preserves the primary historical or textual sense while linking it to a bounded figural or canonical correspondence.'
  },
  midrashic_polysemy: {
    label: 'Layered Polysemy',
    color: '#fbbf24',
    desc: 'Reads multiple simultaneous authoritative registers (e.g., peshat + derash, structural irony, or doctrinal synthesis).'
  },
  allegorical_override: {
    label: 'Allegorical Override',
    color: '#c084fc',
    desc: 'Allows spiritual, doctrinal, or philosophical allegory to supersede or dissolve surface textual tension.'
  },
  indeterminate_play: {
    label: 'Indeterminate Play',
    color: '#fb7185',
    desc: 'Treats signifiers or legal/textual doctrines as structurally open, unstable, or resistant to fixed closure.'
  }
};

export const DEFAULT_MODELS = {
  v1: {
    id: 'v1',
    engine: 'cube',
    label: 'V1: Cognitive-Epistemic PCA',
    subtitle: 'Who is the reader — transcendent alignment, linguistic/cognitive mode, and epistemic openness.',
    axes: [
      {
        key: 'c1',
        title: 'Devotional / Transcendent Alignment',
        neg: 'Materialist Exclusion',
        pos: 'Transcendent Alignment',
        shortNeg: 'Materialist (-)',
        shortPos: 'Transcendent (+)',
        anchors: [
          { score: '-1.0', name: 'Strict Materialist Exclusion', desc: 'Explicitly rejects transcendent reality; treats sacred claims as purely human artifacts.' },
          { score: '-0.5', name: 'Secular / Naturalist Lean', desc: 'Operates without transcendent commitment, though without polemical hostility.' },
          { score: '0.0', name: 'Ontologically Bracketed', desc: 'Suspends metaphysical judgment to analyze the text descriptively or non-dually.' },
          { score: '+0.5', name: 'Committed Non-Literal Faith', desc: 'Affirms transcendent reality mediated through historical, human, and cultural forms.' },
          { score: '+1.0', name: 'Maximal Transcendent Alignment', desc: 'Places divine revelation and devotional fidelity at the center of interpretation.' }
        ]
      },
      {
        key: 'c2',
        title: 'Linguistic / Cognitive Mode',
        neg: 'Wooden Surface Reading',
        pos: 'Rhetorical & Symbolic Fluency',
        shortNeg: 'Wooden (-)',
        shortPos: 'Rhetorical (+)',
        anchors: [
          { score: '-1.0', name: 'Wooden Forensic Literalism', desc: 'Decodes every phrase as flat, single-plane journalism; reads poetic metaphor, idiom, and hyperbole literally.' },
          { score: '-0.5', name: 'Constrained Surface Reading', desc: 'Relies heavily on direct surface prose; recognizes only unmistakable, explicitly flagged figures of speech.' },
          { score: '0.0', name: 'Disciplined Rhetorical Realism', desc: 'Reads narrative realistically while comfortably decoding genre conventions, irony, and divine accommodation.' },
          { score: '+0.5', name: 'High Rhetorical & Figural Fluency', desc: 'Moves fluidly across poetic metaphor, structural irony, acoustic wordplay, and canonical imagery.' },
          { score: '+1.0', name: 'Maximal Symbolic / Apophatic Fluency', desc: 'Treats textual language as radically figurative, poetic, or apophatic, pointing beyond finite propositions.' }
        ]
      },
      {
        key: 'c3',
        title: 'Epistemic Fallibilism',
        neg: 'Dogmatic Closure',
        pos: 'Epistemic Fallibilism',
        shortNeg: 'Dogmatic (-)',
        shortPos: 'Fallibilist (+)',
        anchors: [
          { score: '-1.0', name: 'Dogmatic Closure', desc: 'Treats conclusions as incorrigible axioms; counter-evidence is rejected or harmonized away.' },
          { score: '-0.5', name: 'Confessional Stability', desc: 'Holds strong institutional or methodological commitments; revises only secondary details.' },
          { score: '0.0', name: 'Measured Openness', desc: 'Holds working commitments firmly while acknowledging real interpretive ambiguity.' },
          { score: '+0.5', name: 'Provisional Inquiry', desc: 'Treats conclusions as best-current inferences open to revision from new evidence.' },
          { score: '+1.0', name: 'Radical Fallibilism (Quest)', desc: 'Treats doubt, paradox, and ongoing revision as permanent virtues of interpretation.' }
        ]
      }
    ]
  },

  v2: {
    id: 'v2',
    engine: 'cube',
    label: 'V2: Method-Boundary Cube',
    subtitle: 'What exegetical rules govern the reading — normative claim, referential multiplicity, and borders.',
    axes: [
      {
        key: 'a1',
        title: 'Normative Claim',
        neg: 'Polemical Suspicion',
        pos: 'Binding Authority',
        shortNeg: 'Suspicion (-)',
        shortPos: 'Normative (+)',
        anchors: [
          { score: '-1.0', name: 'Polemical Suspicion', desc: 'Stands over the text to debunk, expose ideology, or dismantle its authority.' },
          { score: '-0.5', name: 'Critical Distance', desc: 'Grants literary or historical weight while withholding binding personal or communal authority.' },
          { score: '0.0', name: 'Descriptive Neutrality', desc: 'Analyzes mechanics and history without claiming authority or prosecuting suspicion.' },
          { score: '+0.5', name: 'Constructive Authority', desc: 'Grants weighty moral, theological, or civic claim while permitting internal critique.' },
          { score: '+1.0', name: 'Binding Sovereign Authority', desc: 'Submits reader and community directly to the text’s normative claim.' }
        ]
      },
      {
        key: 'a2',
        title: 'Referential Multiplicity',
        neg: 'Single Intended Sense',
        pos: 'Multi-Level Polysemy',
        shortNeg: 'Single Sense (-)',
        shortPos: 'Multi-Level (+)',
        anchors: [
          { score: '-1.0', name: 'Strict Single Referent', desc: 'Enforces one closed meaning with zero layering; rejects typology, secondary fulfillment, or double entendre.' },
          { score: '-0.5', name: 'Plain Rhetorical Sense', desc: 'One intended meaning decoded via ordinary prose OR genre-appropriate poetic metaphor and accommodation (e.g., Calvin on Gen 27 & Ps 18).' },
          { score: '0.0', name: 'Bounded Dual-Level Correspondence', desc: 'Historical/surface sense remains intact while supporting one disciplined figural or canonical resonance (e.g., Frei, Calvin on Gen 32).' },
          { score: '+0.5', name: 'Structured Multi-Level Polysemy', desc: 'Two or more simultaneous authoritative senses coexist without erasing the surface (e.g., Calvin on Ps 22, Rashi’s peshat + derash).' },
          { score: '+1.0', name: 'Maximal / Overriding Polysemy', desc: 'Spiritual allegory or boundless signifier play overrides or dissolves surface coherence (e.g., Augustine on Gen 27, Deconstruction).' }
        ]
      },
      {
        key: 'a3',
        title: 'Boundary Permeability',
        neg: 'Intratextual',
        pos: 'Intertextual',
        shortNeg: 'Intratextual (-)',
        shortPos: 'Intertextual (+)',
        anchors: [
          { score: '-1.0', name: 'Closed Intratextuality', desc: 'Adjudicates meaning strictly inside the canon’s internal cross-references; external fields cannot revise it.' },
          { score: '-0.5', name: 'Bounded Intratextuality', desc: 'Prioritizes the text’s internal grammar while borrowing external tools (philology, logic) only ad hoc.' },
          { score: '0.0', name: 'Dialogical Border', desc: 'Places textual tradition and external scholarship in mutual, reciprocal conversation.' },
          { score: '+0.5', name: 'Strong Intertextuality', desc: 'Routinely tests and reframes textual claims through archaeology, comparative folklore, or social science.' },
          { score: '+1.0', name: 'Unbounded Intertextuality', desc: 'Treats the text as fully porous; meaning is constructed across external sciences, philosophies, and canons.' }
        ]
      }
    ]
  },

  v3: {
    id: 'v3',
    engine: 'prism',
    label: 'V3: Locus-Stance Prism',
    subtitle: 'Where meaning lives (Behind + Inside + In Front = 1.00) crossed with Hermeneutic Stance.',
    vertices: [
      { key: 'pB', label: 'Behind the Text', short: 'Behind (Origins)', desc: 'Authorial intent, oral origins, scribal redaction, and historical/socio-political reconstruction.' },
      { key: 'pI', label: 'Inside the Text', short: 'Inside (Structure)', desc: 'Autonomous linguistic structure, grammar, Leitwörter, narrative form, and final canonical shape.' },
      { key: 'pF', label: 'In Front of the Text', short: 'In Front (Reader)', desc: 'Reader/community encounter, ethical appropriation, liturgical or political reception.' }
    ],
    vertical: {
      key: 's',
      title: 'Hermeneutic Stance',
      neg: 'Suspicion / Resistance',
      pos: 'Trust / Retrieval',
      shortNeg: 'Suspicion (-)',
      shortPos: 'Trust (+)',
      anchors: [
        { score: '-1.0', name: 'Active Resistance', desc: 'Reads directly against the grain to expose oppression, deceit, or internal collapse.' },
        { score: '-0.5', name: 'Skeptical Interrogation', desc: 'Emphasizes hidden agendas, seams, or biases over constructive value.' },
        { score: '0.0', name: 'Analytic Neutrality', desc: 'Describes how meaning operates at the chosen locus without advocating or debunking.' },
        { score: '+0.5', name: 'Charitable Retrieval', desc: 'Reads sympathetically for enduring psychological, ethical, or theological insight.' },
        { score: '+1.0', name: 'Confessional / Normative Trust', desc: 'Embraces the locus as authoritative, redemptive, or binding truth.' }
      ]
    }
  }
};

export const PRISM_ALLOCATION_RUBRIC = [
  { range: '0.00 – 0.10', tier: 'Negligible / Excluded', desc: 'Explicitly bracketed out or treated as irrelevant to valid interpretation.' },
  { range: '0.15 – 0.25', tier: 'Secondary Support', desc: 'Consulted for background context without driving the final verdict.' },
  { range: '0.30 – 0.45', tier: 'Balanced / Shared', desc: 'Shares primary weight equally with one or both other loci (e.g., Rashi splitting Inside/In Front 0.45 / 0.45).' },
  { range: '0.50 – 0.70', tier: 'Primary Driver', desc: 'The decisive site where meaning is anchored, while acknowledging secondary constraints.' },
  { range: '0.75 – 1.00', tier: 'Exclusive / Purist', desc: 'Treats this locus as virtually the sole legitimate seat of meaning.' }
];

export const PRESETS = {
  genesis: {
    schema_version: '1.0',
    project: 'Genesis: Jacob Cycle (Gen 27 → Gen 32)',
    domain: 'biblical_exegesis',
    passages: [
      { id: 'P1', label: 'Gen 27:19 (Stolen Blessing)' },
      { id: 'P2', label: 'Gen 32:24–30 (Jabbok Wrestling)' }
    ],
    readers: [
      {
        id: 'rashi',
        name: 'Rashi',
        school: 'Classical Rabbinic (Peshat + Derash)',
        provenance: 'canonical',
        uncertainty: 0.08,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'midrashic_polysemy',
            evidence: 'Splits Gen 27:19 syntactically ("It is I; Esau is your firstborn") via Midrash to absolve Jacob of lying, reading Jacob/Esau typologically as Israel vs. Rome.',
            axis_rationale: 'V1: high rhetorical/grammatical fluency (+0.60). V2: binding authority (+0.95), structured peshat/derash multiplicity (+0.70), closed Torah boundaries (-0.85). V3: balanced Inside (0.45) and In Front (0.45).',
            v1: [0.90, 0.60, -0.60],
            v2: [0.95, 0.70, -0.85],
            v3: [0.10, 0.45, 0.45, 0.95]
          },
          P2: {
            register_mode: 'midrashic_polysemy',
            evidence: 'Identifies the nocturnal opponent via Midrash as Esau’s guardian angel and connects the displaced hip sinew directly to halakhic dietary law.',
            axis_rationale: 'Method-invariant shift (||Δv|| = 0.16): deepens layered midrashic multiplicity (+0.85) and nudges locus toward communal halakhic application in front of the text (0.55).',
            v1: [0.90, 0.75, -0.65],
            v2: [0.95, 0.85, -0.90],
            v3: [0.05, 0.40, 0.55, 0.95]
          }
        }
      },
      {
        id: 'augustine',
        name: 'Augustine',
        school: 'Patristic Typological Allegory',
        provenance: 'canonical',
        uncertainty: 0.08,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'allegorical_override',
            evidence: 'In Contra Mendacium declares Jacob’s disguise "not a lie, but a mystery" — prefiguring Christ taking on sinful humanity and the Gentile Church inheriting the elder’s blessing.',
            axis_rationale: 'V1: maximal symbolic fluency (+0.90). V2: overriding allegorical multiplicity (+0.90), moderately permeable (-0.35) through Neoplatonic ethics. V3: ecclesial meaning in front of the text (0.70).',
            v1: [0.90, 0.90, -0.40],
            v2: [0.95, 0.90, -0.35],
            v3: [0.10, 0.20, 0.70, 0.95]
          },
          P2: {
            register_mode: 'typological_dual',
            evidence: 'Reads Jacob’s blessing and permanent limp as Christological typology of Israel both blessed and weakened alongside the emergent Church.',
            axis_rationale: 'Method-invariant (||Δv|| = 0.16): pulls slightly more intratextual (-0.50) and centers even further on ecclesial meaning in front of the text (0.80).',
            v1: [0.90, 0.90, -0.45],
            v2: [0.95, 0.95, -0.50],
            v3: [0.05, 0.15, 0.80, 0.95]
          }
        }
      },
      {
        id: 'calvin',
        name: 'John Calvin',
        school: 'Reformation Grammatical-Historical',
        provenance: 'canonical',
        uncertainty: 0.08,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'plain_rhetorical',
            evidence: 'Commentary on Genesis 27 explicitly rejects Augustine’s allegory; condemns Jacob and Rebekah’s deception as real sin of impatience overruled by sovereign election.',
            axis_rationale: 'V1: disciplined humanist rhetorical realism (-0.15, not wooden literalism). V2: single intended moral-historical referent (-0.65) inside Sola Scriptura (-0.60). V3: Moses’s historical intent behind text (0.65).',
            v1: [0.90, -0.15, -0.75],
            v2: [0.95, -0.65, -0.60],
            v3: [0.65, 0.25, 0.10, 0.90]
          },
          P2: {
            register_mode: 'typological_dual',
            evidence: 'Commentary on Genesis 32 rejects a flat literal reading of Jacob overpowering Almighty God; reframes combat as a visionary spiritual trial testing every believer’s faith.',
            axis_rationale: 'V1: activates rhetorical accommodation (+0.35). V2: jumps +0.80 along Referential Multiplicity (+0.15) into dual-level historical vision + paradigm of faith. V3: shifts toward pastoral application (0.50).',
            v1: [0.90, 0.35, -0.55],
            v2: [0.95, 0.15, -0.55],
            v3: [0.25, 0.25, 0.50, 0.90]
          }
        }
      },
      {
        id: 'frei',
        name: 'Hans Frei',
        school: 'Postliberal Narrative Realism',
        provenance: 'canonical',
        uncertainty: 0.09,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'typological_dual',
            evidence: 'Reads Genesis 27 as unsubstitutable "realistic, history-like narrative": meaning resides strictly in the interplay of flawed characters and divine promise.',
            axis_rationale: 'V1: nuanced narrative realism (+0.35). V2: bounded dual-level correspondence (+0.25) with intratextual borders (-0.50). V3: strongly anchored inside the text (0.80).',
            v1: [0.80, 0.35, 0.15],
            v2: [0.85, 0.25, -0.50],
            v3: [0.05, 0.80, 0.15, 0.85]
          },
          P2: {
            register_mode: 'typological_dual',
            evidence: 'Maintains realistic narrative rendering while allowing the text’s deliberately elusive pronouns ("a man" / "God") to widen figural coherence.',
            axis_rationale: 'Disciplined shift (||Δv|| = 0.21) toward richer figural correspondence (+0.45) while holding locus firmly inside the text (0.75).',
            v1: [0.80, 0.50, 0.20],
            v2: [0.85, 0.45, -0.55],
            v3: [0.05, 0.75, 0.20, 0.85]
          }
        }
      },
      {
        id: 'alter',
        name: 'Robert Alter',
        school: 'Secular Literary Narratology',
        provenance: 'canonical',
        uncertainty: 0.09,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'midrashic_polysemy',
            evidence: 'Reads Genesis 27 as artfully crafted historicized prose fiction driven by Hebrew Leitwörter (bekhorah/berakhah, voice), reticent psychology, and ironic foreshadowing.',
            axis_rationale: 'V1: maximal literary/rhetorical fluency (+0.85). V2: critical distance (-0.35), layered ironic multiplicity (+0.85), strong intertextuality (+0.70). V3: anchored inside prose structure (0.75).',
            v1: [-0.30, 0.85, 0.75],
            v2: [-0.35, 0.85, 0.70],
            v3: [0.15, 0.75, 0.10, 0.20]
          },
          P2: {
            register_mode: 'midrashic_polysemy',
            evidence: 'Highlights acoustic mirror-play (Ya’aqov / Yabboq / ye’aveq) while explicitly invoking archaic pre-Israelite river-spirit folklore beneath the literary artistry.',
            axis_rationale: 'Widens intertextual permeability (+0.85) in V2 and executes a clear V3 slide toward Behind-the-Text folklore origins (0.15 → 0.35).',
            v1: [-0.20, 0.90, 0.80],
            v2: [-0.20, 0.95, 0.85],
            v3: [0.35, 0.55, 0.10, 0.25]
          }
        }
      }
    ]
  },

  constitution: {
    schema_version: '1.0',
    project: 'U.S. Constitution (1st Amend. → 14th Amend.) — Secular v1: null',
    domain: 'constitutional_law',
    passages: [
      { id: 'P1', label: '1st Amend. (Free Speech Clause)' },
      { id: 'P2', label: '14th Amend. (Due Process Clause)' }
    ],
    readers: [
      {
        id: 'originalism',
        name: 'Original Public Meaning',
        school: 'Constitutional Originalism',
        provenance: 'reconstructed',
        uncertainty: 0.16,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'plain_rhetorical',
            evidence: 'Fixes the scope of protected speech to 1791 public linguistic usage, founding-era dictionaries, and common-law idioms rather than wooden dictionary literalism.',
            axis_rationale: 'v1 omitted (secular). High normative authority (+0.90), single original public referent (-0.75), closed historical canon (-0.70); overwhelmingly behind the text (0.75).',
            v1: null,
            v2: [0.90, -0.75, -0.70],
            v3: [0.75, 0.20, 0.05, 0.90]
          },
          P2: {
            register_mode: 'plain_rhetorical',
            evidence: 'Anchors 14th Amendment substantive rights strictly to 1868 public understanding and deeply rooted historical traditions.',
            axis_rationale: 'v1 omitted (secular). Slight openness to historical reconstruction debate (-0.50) while tightening behind-the-text reliance (0.80).',
            v1: null,
            v2: [0.90, -0.60, -0.50],
            v3: [0.80, 0.15, 0.05, 0.90]
          }
        }
      },
      {
        id: 'purposivism',
        name: 'Purposivist / Structural',
        school: 'Institutional & Structural Jurisprudence',
        provenance: 'reconstructed',
        uncertainty: 0.18,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'typological_dual',
            evidence: 'Balances textual speech protections against structural democratic self-governance and institutional precedent.',
            axis_rationale: 'v1 omitted (secular). High constitutional authority (+0.85), dual-level text + democratic purpose (+0.25), dialogical borders (+0.15); balanced across Behind/Inside/In Front.',
            v1: null,
            v2: [0.85, 0.25, 0.15],
            v3: [0.35, 0.40, 0.25, 0.85]
          },
          P2: {
            register_mode: 'midrashic_polysemy',
            evidence: 'Treats the open-textured Due Process clause as requiring doctrinal synthesis across evolving precedent and institutional consequences.',
            axis_rationale: 'v1 omitted (secular). Noticeable elasticity toward layered doctrinal multiplicity (+0.55), intertextual dialogue (+0.45), and contemporary institutional effects (0.45).',
            v1: null,
            v2: [0.85, 0.55, 0.45],
            v3: [0.25, 0.30, 0.45, 0.85]
          }
        }
      },
      {
        id: 'living_const',
        name: 'Living Constitutionalism',
        school: 'Moral-Pragmatic Constitutionalism',
        provenance: 'reconstructed',
        uncertainty: 0.18,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'typological_dual',
            evidence: 'Translates enduring free-speech principles into contemporary digital platforms and pluralistic civic norms.',
            axis_rationale: 'v1 omitted (secular). Constructive binding authority (+0.80), layered normative application (+0.70), strong intertextual engagement (+0.65); centered in front of the text (0.65).',
            v1: null,
            v2: [0.80, 0.70, 0.65],
            v3: [0.10, 0.25, 0.65, 0.85]
          },
          P2: {
            register_mode: 'midrashic_polysemy',
            evidence: 'Centers evolving moral autonomy and equal dignity standards in front of the text to adjudicate unenumerated liberty claims.',
            axis_rationale: 'v1 omitted (secular). Shifts higher on multi-level multiplicity (+0.90), intertextuality (+0.85), and contemporary community reception (0.80).',
            v1: null,
            v2: [0.85, 0.90, 0.85],
            v3: [0.05, 0.15, 0.80, 0.85]
          }
        }
      },
      {
        id: 'cls',
        name: 'Critical Legal Studies',
        school: 'Ideological & Indeterminacy Critique',
        provenance: 'reconstructed',
        uncertainty: 0.20,
        human_audited: true,
        passages: {
          P1: {
            register_mode: 'indeterminate_play',
            evidence: 'Interrogates neutral free-speech doctrine as an ideological framework that frequently shields entrenched economic power.',
            axis_rationale: 'v1 omitted (secular). Suspicious normative posture (-0.75), high doctrinal indeterminacy (+0.75), unbounded social-theory intertextuality (+0.85); centered in front of text (-0.85 stance).',
            v1: null,
            v2: [-0.75, 0.75, 0.85],
            v3: [0.20, 0.15, 0.65, -0.85]
          },
          P2: {
            register_mode: 'indeterminate_play',
            evidence: 'Critiques Due Process jurisprudence as structurally indeterminate and historically selective in whose liberty receives protection.',
            axis_rationale: 'v1 omitted (secular). Deepens suspicion (-0.80), indeterminacy (+0.85), and contemporary power critique in front of the text (0.75).',
            v1: null,
            v2: [-0.80, 0.85, 0.90],
            v3: [0.15, 0.10, 0.75, -0.85]
          }
        }
      }
    ]
  }
};

export function buildLlmPrompt({
  project = 'Custom Hermeneutics Study',
  domain = 'biblical_exegesis',
  p1 = 'Passage 1 Crux',
  p2 = '',
  readersText = '',
  secularNullV1 = false
}) {
  const hasP2 = Boolean(p2 && p2.trim());
  const passagesJson = hasP2
    ? `[\n    { "id": "P1", "label": "${p1.trim()}" },\n    { "id": "P2", "label": "${p2.trim()}" }\n  ]`
    : `[\n    { "id": "P1", "label": "${p1.trim()}" }\n  ]`;

  const readersList = readersText.trim()
    ? readersText.trim()
    : '- [Include at least 2 canonical benchmark interpreters]\n- [Add target or exploratory readers]';

  const v1Instruction = secularNullV1
    ? 'SECULAR TEXT MODE ENABLED: Set "v1": null for every passage entry so Transcendent Alignment is not forced onto a secular text.'
    : 'Score "v1": [c1, c2, c3] in [-1.0, +1.0] (or set "v1": null only if the text is purely secular and transcendent alignment does not apply).';

  const formatAnchors = (model) =>
    model.axes
      .map(
        (ax) =>
          `  * ${ax.key} (${ax.title}: ${ax.neg} [-1.0] to ${ax.pos} [+1.0]):\n` +
          ax.anchors.map((a) => `      ${a.score}: ${a.name} — ${a.desc}`).join('\n')
      )
      .join('\n');

  const v3VerticalAnchors = DEFAULT_MODELS.v3.vertical.anchors
    .map((a) => `      ${a.score}: ${a.name} — ${a.desc}`)
    .join('\n');

  const registerModeLines = Object.entries(REGISTER_MODES)
    .map(([key, meta]) => `      - "${key}" (${meta.label}): ${meta.desc}`)
    .join('\n');

  return [
    'You are scoring hermeneutic positions for the Comparative Hermeneutics Workbench (Schema v1.0).',
    'Output ONLY valid JSON matching the exact schema below. Do not include commentary outside the JSON.',
    '',
    '=== STUDY SCOPE ===',
    `Project: ${project.trim() || 'Custom Hermeneutics Study'}`,
    `Domain: ${domain}`,
    `Passages (MAX 2):`,
    `  P1: ${p1.trim() || 'Specify Passage 1 Crux'}`,
    hasP2 ? `  P2: ${p2.trim()}` : '  P2: (None — 1-passage static comparison)',
    'Target Readers / Schools:',
    readersList,
    '',
    '=== STRICT EPISTEMIC & VALIDATION RULES ===',
    '1. EVIDENCE-FIRST: For every reader and passage, write concrete "evidence" and "axis_rationale" BEFORE choosing numeric coordinates.',
    `2. V1 RULE: ${v1Instruction}`,
    '3. DO NOT BLUR METAPHOR WITH POLYSEMY:',
    '   - V1.c2 measures Linguistic/Cognitive Mode (wooden surface [-1.0] vs. rhetorical/symbolic fluency [+1.0]).',
    '   - V2.a2 measures Referential Multiplicity ONLY (single intended sense [-1.0] vs. multiple coexisting senses [+1.0]).',
    '   - Genre-appropriate metaphor, idiom, or divine accommodation that decodes to ONE intended meaning stays negative on V2.a2 (-0.75 to -0.40) and uses register_mode: "plain_rhetorical".',
    '4. OPTIONAL REGISTER MODE TAG: Include "register_mode" on each passage using one of these 6 values:',
    registerModeLines,
    '5. BOUNDS: All v1, v2, and v3 stance (s) coordinates must be numbers in [-1.0, +1.0].',
    '6. SIMPLEX RULE: For v3 = [pB, pI, pF, s], weights pB, pI, pF must each be >= 0.0 and sum to EXACTLY 1.00.',
    '7. PROVENANCE & UNCERTAINTY FLOOR:',
    '   - "canonical" (extensively studied historical exegete/school): uncertainty 0.03 to 0.15',
    '   - "reconstructed" (documented composite movement/school): uncertainty 0.12 to 0.25',
    '   - "exploratory" (novel/personal/first-time reading): uncertainty MUST be >= 0.25 (range 0.25 to 0.45)',
    '8. Set "human_audited": false on all LLM-generated readers.',
    '',
    '=== 5-POINT ANCHORED RUBRICS ===',
    'V1 (Cognitive-Epistemic Cube: [c1, c2, c3]):',
    formatAnchors(DEFAULT_MODELS.v1),
    '',
    'V2 (Method-Boundary Cube: [a1, a2, a3]):',
    formatAnchors(DEFAULT_MODELS.v2),
    '',
    'V3 (Locus-Stance Prism: [pB, pI, pF, s]):',
    '  * Horizontal Simplex (pB + pI + pF = 1.00):',
    '      pB = Behind the Text (authorial intent, origins, redaction, history)',
    '      pI = Inside the Text (autonomous grammar, Leitwörter, narrative structure)',
    '      pF = In Front of the Text (reader/community encounter, ethical/liturgical reception)',
    '      Weight guide: 0.00-0.10 Negligible | 0.15-0.25 Secondary | 0.30-0.45 Balanced | 0.50-0.70 Primary | 0.75-1.00 Exclusive',
    '  * Vertical Stance (s: Suspicion [-1.0] to Trust [+1.0]):',
    v3VerticalAnchors,
    '',
    '=== REQUIRED JSON OUTPUT FORMAT ===',
    '{',
    '  "schema_version": "1.0",',
    `  "project": "${project.trim() || 'Custom Hermeneutics Study'}",`,
    `  "domain": "${domain}",`,
    `  "passages": ${passagesJson},`,
    '  "readers": [',
    '    {',
    '      "id": "unique_snake_case_id",',
    '      "name": "Display Name",',
    '      "school": "Hermeneutic School or Label",',
    '      "provenance": "canonical | reconstructed | exploratory",',
    '      "uncertainty": 0.08,',
    '      "human_audited": false,',
    '      "passages": {',
    '        "P1": {',
    '          "register_mode": "wooden_surface | plain_rhetorical | typological_dual | midrashic_polysemy | allegorical_override | indeterminate_play",',
    '          "evidence": "Specific textual argument or primary-source stance on P1.",',
    '          "axis_rationale": "Concise justification linking evidence to each axis score.",',
    `          "v1": ${secularNullV1 ? 'null' : '[0.00, 0.00, 0.00]'},`,
    '          "v2": [0.00, 0.00, 0.00],',
    '          "v3": [0.34, 0.33, 0.33, 0.00]',
    '        }' + (hasP2
      ? ',\n        "P2": {\n          "register_mode": "wooden_surface | plain_rhetorical | typological_dual | midrashic_polysemy | allegorical_override | indeterminate_play",\n          "evidence": "Specific textual argument on P2.",\n          "axis_rationale": "Why coordinates stayed stable or shifted from P1 to P2.",\n          "v1": ' +
        (secularNullV1 ? 'null' : '[0.00, 0.00, 0.00]') +
        ',\n          "v2": [0.00, 0.00, 0.00],\n          "v3": [0.34, 0.33, 0.33, 0.00]\n        }'
      : ''),
    '      }',
    '    }',
    '  ]',
    '}'
  ].join('\n');
}
