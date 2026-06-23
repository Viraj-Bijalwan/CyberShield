# CyberShield

CyberShield is an immersive, privacy-first cybersecurity workspace and threat intelligence simulation suite. Built entirely with a zero-dependency client-side architecture, the platform empowers users to analyze personal data vulnerability vectors, test credential resilience, and visualize live global threat dynamics in real-time through a terminal-inspired ecosystem.

---

## Live Demo & Deployment
* **Live Deployment:** [Insert Your Vercel Link Here]
* **Project Presentation Video:** [Insert Your Demo Video Link Here]

---

## Key Features

### 1. Real-Time Global Threat Map
An interactive, high-performance geospatial projection mapping mock cyber-attack vectors across the globe. Powered by low-overhead canvas manipulation, it utilizes quadratic bezier curves to animate real-time network threats at a locked 60 FPS.

### 2. PhishGuard Heuristic Analyzer
A client-side security utility that dissects submitted URLs to detect phishing indicators. It runs heuristic validation checks for:
* Nested and high-risk subdomains
* Obfuscated paths and character replacements
* Homograph (Punycode) lookalike domain vectors

### 3. Password Entropy Simulator
A cryptographic strength validator that determines the raw thermodynamic entropy of user credentials. It computes the algorithmic resistance of strings using the character-pool complexity model:
`E = L * log2(R)` (where L is length and R is pool size), accurately calculating brute-force crack time projections.

### 4. Dark Web Breach Intelligence
A zero-knowledge OSINT simulation that securely evaluates identifiers against historical leak databases. It utilizes client-side local string hashing to protect plaintext privacy before running lookups.

### 5. PrivacyScore Assessment
An 8-vector comprehensive behavioral audit evaluating operational security, device hygiene, and exposure risk. It features a non-linear weighted state tracking matrix to generate diagnostic threat profiles.

---

## Tech Stack & Architecture

To optimize for raw execution speeds, absolute privacy, and zero server-side vulnerabilities, CyberShield was engineered using a completely native frontend stack:

* **Core Structure:** HTML5 (Semantic Architecture)
* **Styling & Theme Engine:** CSS3 (Custom Variables, Tailored Dark Mode System)
* **Dynamic Logic Engines:** Vanilla ECMAScript 6+ (ES6+ JavaScript)
* **Geospatial Mapping:** D3.js & TopoJSON (Parsed dynamically onto an HTML5 Canvas context)

---

## Engineering & Contributions

* **Viraj Bijalwan (Lead Systems Architect & Core Developer):** Engineered and executed the entire end-to-end technical implementation of the CyberShield ecosystem. Architected the multi-module JavaScript engine, formulated the mathematical entropy models, implemented the TopoJSON canvas coordinate extraction matrix, and managed the continuous deployment pipeline to Vercel.
* **Navya Adlakha (Strategic Narrative & Product Presentation):** Spearheaded the project's market positioning, authored the comprehensive technical write-up, and storyboarded the visual pacing for the final presentation framework.
* **Prakhar Singhal (Project Contributor):** Assisted with initial cybersecurity topic research and concept validation.
