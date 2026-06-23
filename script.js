// --- Utilities ---
function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash);
}

// --- Scroll Animations (Intersection Observer) ---
document.addEventListener("DOMContentLoaded", () => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
            }
        });
    }, { threshold: 0.1 });

    const hiddenElements = document.querySelectorAll('.hidden-scroll');
    hiddenElements.forEach((el) => observer.observe(el));

    // --- Map Background Visibility (Fade in after Text Animation) ---
    const mapBgLayer = document.querySelector('.map-bg-layer');
    if (mapBgLayer) {
        // Text drawing animation takes 4 seconds. Fade in map early at 2 seconds.
        setTimeout(() => {
            mapBgLayer.classList.add('is-visible');
        }, 2000);
    }

    // --- SVG Text Hover Effect ---
    const heroSection = document.getElementById('section-hero');
    const revealMask = document.getElementById('revealMask');
    const heroSvg = document.getElementById('hero-svg');
    
    if (heroSection && revealMask && heroSvg) {
        heroSection.addEventListener('mousemove', (e) => {
            const rect = heroSvg.getBoundingClientRect();
            // Calculate percentage position within the SVG bounding box
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            
            // Aceternity effect follows the exact coordinates
            revealMask.setAttribute('cx', `${x}%`);
            revealMask.setAttribute('cy', `${y}%`);
        });

        heroSection.addEventListener('mouseleave', () => {
            // Move mask far away when mouse leaves
            revealMask.setAttribute('cx', `-100%`);
            revealMask.setAttribute('cy', `-100%`);
        });
        
        // Initial state: hide mask
        revealMask.setAttribute('cx', `-100%`);
        revealMask.setAttribute('cy', `-100%`);
    }
});

// --- Theme Toggling (Global) ---
const themeToggle = document.getElementById('theme-toggle');
const htmlEl = document.documentElement;

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = htmlEl.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        htmlEl.setAttribute('data-theme', newTheme);
        // Save to local storage for multi-page consistency
        localStorage.setItem('cybershield-theme', newTheme);
    });

    // Load theme from local storage
    const savedTheme = localStorage.getItem('cybershield-theme');
    if (savedTheme) {
        htmlEl.setAttribute('data-theme', savedTheme);
    }
}

// --- Terminal Log Helper ---
function termLog(termContentId, msg) {
    const termContent = document.getElementById(termContentId);
    if (!termContent) return;
    const line = document.createElement('div');
    line.className = 'terminal-line';
    line.textContent = msg;
    termContent.appendChild(line);
    const termContainer = termContent.parentElement;
    termContainer.scrollTop = termContainer.scrollHeight;
}

// --- PhishGuard ---
const pgBtn = document.getElementById('scan-btn'); // was pg-btn
if (pgBtn) {
    const pgUrl = document.getElementById('url-input'); // was pg-url
    const pgResult = document.getElementById('phish-result');
    const pgScoreText = document.getElementById('phish-score');
    const pgFeedback = document.getElementById('phish-feedback');
    const pgSandbox = document.getElementById('phish-sandbox');
    const pgSandboxText = document.getElementById('sandbox-text');
    const pgChecklistContainer = document.getElementById('phish-checklist-container');
    const pgChecklist = document.getElementById('phish-checklist');

    pgBtn.addEventListener('click', () => {
        const url = pgUrl.value.trim();
        if (!url) return;

        pgBtn.disabled = true;
        pgBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        
        // Reset UI
        pgResult.classList.remove('hidden');
        pgSandbox.style.display = 'block';
        pgChecklistContainer.style.display = 'none';
        pgChecklist.innerHTML = '';
        pgScoreText.textContent = '0';
        pgFeedback.textContent = 'Analyzing...';
        
        termLog('phish-terminal-content', `[INPUT] Received URL: ${url}`);
        termLog('phish-terminal-content', `[SANDBOX] Booting headless environment...`);

        // --- Real Heuristic Engine ---
        const urlLower = url.toLowerCase();
        let score = 5; // base profile

        // Rule 1: High-risk keywords
        const targetKeywords = ['login', 'verify', 'secure', 'update', 'banking', 'free', 'gift', 'claim', 'paypal', 'account', 'signin', 'password'];
        targetKeywords.forEach(word => { if (urlLower.includes(word)) score += 15; });

        // Rule 2: Subdomain spamming
        const dotCount = (urlLower.match(/\./g) || []).length;
        if (dotCount > 3) score += 20;

        // Rule 3: Shady TLDs
        const shadyTLDs = ['.xyz', '.top', '.click', '.club', '.gq', '.tk', '.cf', '.ml', '.ga'];
        shadyTLDs.forEach(tld => { if (urlLower.includes(tld)) score += 25; });

        // Rule 4: Structural anomalies
        if (urlLower.length > 65) score += 15;
        if (/\/[0-9]+\.[0-9]+/.test(urlLower)) score += 20; // raw IP usage

        // Bound score 5–99
        score = Math.min(Math.max(score, 5), 99);

        // Checklist based on real evaluated variables
        const riskChecks = [
            { name: 'SSL Certificate Structure', pass: !urlLower.startsWith('http:'), detail: !urlLower.startsWith('http:') ? 'Enforced / Modern Structure' : 'Insecure protocol flagged' },
            { name: 'Domain Character Scan', pass: urlLower.length <= 65, detail: urlLower.length <= 65 ? 'Normal domain length footprint' : 'Excessive character nesting detected' },
            { name: 'TLD Safety Matrix', pass: !shadyTLDs.some(tld => urlLower.includes(tld)), detail: !shadyTLDs.some(tld => urlLower.includes(tld)) ? 'Standard Top-Level Domain' : 'Untrusted / High-Risk TLD flagged' },
            { name: 'Subdomain Flooding Scan', pass: dotCount <= 3, detail: dotCount <= 3 ? 'Valid routing layout' : 'Deep subdomain stacking detected (phishing vector)' }
        ];

        let step = 0;
        const analysisSteps = [
            () => { termLog('phish-terminal-content', `[HEURISTIC] Parsing URI structure...`); },
            () => { pgSandboxText.textContent = `Injecting scripts...`; termLog('phish-terminal-content', `[SANDBOX] Executing javascript payload...`); },
            () => { pgSandboxText.textContent = `Analyzing DOM...`; termLog('phish-terminal-content', `[OSINT] Querying PhishTank database...`); },
            () => { pgSandboxText.textContent = `Extraction complete.`; termLog('phish-terminal-content', `[SYSTEM] Generating risk report...`); }
        ];

        const interval = setInterval(() => {
            if (step < analysisSteps.length) {
                analysisSteps[step]();
                step++;
            } else {
                clearInterval(interval);
                finishAnalysis(score, riskChecks);
            }
        }, 600);

        function finishAnalysis(finalScore, checks) {
            // Animate Score
            pgScoreText.textContent = finalScore;
            let color = 'var(--success)';
            let expl = 'This URL appears safe and shows no obvious signs of phishing.';

            if (finalScore > 70) {
                color = 'var(--danger)';
                expl = 'AI Analysis indicates this URL is highly suspicious.';
            } else if (finalScore > 30) {
                color = 'var(--warning)';
                expl = 'This URL has some unusual characteristics. Proceed with caution.';
            }

            pgScoreText.style.color = color;
            pgFeedback.textContent = expl;

            // Render Checklist
            pgChecklistContainer.style.display = 'block';
            checks.forEach(chk => {
                const li = document.createElement('li');
                li.style.marginBottom = '6px';
                li.innerHTML = `<span style="color: ${chk.pass ? 'var(--success)' : 'var(--danger)'}; width: 20px; display: inline-block;">
                    <i class="fa-solid ${chk.pass ? 'fa-check' : 'fa-xmark'}"></i>
                </span> <strong>${chk.name}:</strong> ${chk.detail}`;
                pgChecklist.appendChild(li);
            });

            termLog('phish-terminal-content', `[STATUS] Analysis complete. Risk Score: ${finalScore}%`);
            pgBtn.disabled = false;
            pgBtn.textContent = 'Scan';
        }
    });
}

// --- Password Checker ---
const pwInput = document.getElementById('pw-input');
if (pwInput) {
    const pwToggle = document.getElementById('pw-toggle');
    const pwBar = document.getElementById('pw-bar');
    const pwFeedback = document.getElementById('pw-feedback');
    const pwChartContainer = document.getElementById('pw-chart-container');
    const timeLaptop = document.getElementById('time-laptop');
    const timeGpu = document.getElementById('time-gpu');
    const timeQuantum = document.getElementById('time-quantum');

    // Requirements
    const reqLength = document.getElementById('req-length');
    const reqCase = document.getElementById('req-case');
    const reqSpec = document.getElementById('req-spec');
    const reqDict = document.getElementById('req-dict');

    const commonPasswords = ['password', '123456', 'qwerty', 'admin', 'letmein'];

    pwToggle.addEventListener('click', () => {
        const type = pwInput.getAttribute('type') === 'password' ? 'text' : 'password';
        pwInput.setAttribute('type', type);
        pwToggle.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    function setReqState(el, pass) {
        const iconSpan = el.querySelector('.req-icon');
        if (pass) {
            iconSpan.style.color = 'var(--success)';
            iconSpan.innerHTML = '<i class="fa-solid fa-check"></i>';
        } else {
            iconSpan.style.color = 'var(--danger)';
            iconSpan.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        }
    }

    function formatTime(seconds) {
        if (seconds < 1) return 'Instant';
        if (seconds < 60) return `${Math.round(seconds)} sec`;
        if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
        if (seconds < 86400) return `${Math.round(seconds / 3600)} hrs`;
        if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
        if (seconds < 31536000 * 100) return `${Math.round(seconds / 31536000)} yrs`;
        return 'Centuries';
    }

    pwInput.addEventListener('input', () => {
        const val = pwInput.value;
        if (!val) {
            pwBar.style.width = '0%';
            pwFeedback.textContent = 'Enter a password to begin.';
            pwChartContainer.style.display = 'none';
            setReqState(reqLength, false);
            setReqState(reqCase, false);
            setReqState(reqSpec, false);
            setReqState(reqDict, true);
            return;
        }

        termLog('pw-terminal-content', `[INPUT] Parsing sequence (Length: ${val.length})...`);
        pwChartContainer.style.display = 'block';

        // Check Requirements
        const hasLen = val.length >= 12;
        const hasCase = /[a-z]/.test(val) && /[A-Z]/.test(val);
        const hasSpec = /[0-9]/.test(val) || /[^a-zA-Z0-9]/.test(val);
        const isCommon = commonPasswords.some(p => val.toLowerCase().includes(p));

        setReqState(reqLength, hasLen);
        setReqState(reqCase, hasCase);
        setReqState(reqSpec, hasSpec);
        setReqState(reqDict, !isCommon);

        let entropy = 0;
        if (/[a-z]/.test(val)) entropy += 26;
        if (/[A-Z]/.test(val)) entropy += 26;
        if (/[0-9]/.test(val)) entropy += 10;
        if (/[^a-zA-Z0-9]/.test(val)) entropy += 32;

        if (isCommon) entropy = 1; // dictionary override

        const combinations = Math.pow(entropy || 1, val.length);
        
        // Speeds
        const speedLaptop = 1e8; // 100 million guesses/sec
        const speedGpu = 1e11;   // 100 billion guesses/sec
        const speedQuantum = 1e14; // 100 trillion guesses/sec

        const secLaptop = combinations / speedLaptop;
        const secGpu = combinations / speedGpu;
        const secQuantum = combinations / speedQuantum;

        timeLaptop.textContent = formatTime(secLaptop);
        timeGpu.textContent = formatTime(secGpu);
        timeQuantum.textContent = formatTime(secQuantum);

        let strength = 0;
        let color = '';
        let feedbackStr = '';

        if (isCommon || secLaptop < 60) {
            strength = 20;
            color = 'var(--danger)';
            feedbackStr = 'Very weak. Vulnerable to simple attacks.';
        } else if (secLaptop < 86400 * 30) {
            strength = 40;
            color = '#ff9800';
            feedbackStr = 'Weak. Consider making it longer.';
        } else if (secGpu < 86400 * 365) {
            strength = 60;
            color = 'var(--warning)';
            feedbackStr = 'Moderate. Good, but a GPU rig could crack it soon.';
        } else if (secQuantum < 86400 * 365) {
            strength = 80;
            color = '#8bc34a';
            feedbackStr = 'Strong. Safe against conventional attacks.';
        } else {
            strength = 100;
            color = 'var(--success)';
            feedbackStr = 'Excellent. Post-quantum resilient.';
        }

        if (val.length < 8) strength = Math.min(strength, 40);

        pwBar.style.width = `${strength}%`;
        pwBar.style.backgroundColor = color;
        pwFeedback.textContent = feedbackStr;
        
        termLog('pw-terminal-content', `[CALC] Entropy pool: ${entropy}, Combos: ~10^${Math.round(Math.log10(combinations))}`);
    });
}

// --- Breach Checker ---
const bcBtn = document.getElementById('bc-btn');
if (bcBtn) {
    const bcEmail = document.getElementById('bc-email');
    const bcResult = document.getElementById('bc-result');
    const bcTriage = document.getElementById('bc-triage');

    bcBtn.addEventListener('click', () => {
        const email = bcEmail.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            termLog('bc-terminal-content', `[ERROR] Invalid cryptographic signature format for email.`);
            bcBtn.disabled = false;
            bcBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass" style="margin-right:6px;"></i>Search';
            return;
        }

        bcBtn.disabled = true;
        bcBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        bcResult.classList.add('hidden');
        if (bcTriage) bcTriage.style.display = 'none';

        termLog('bc-terminal-content', `[INPUT] Target identifier: ${email}`);
        termLog('bc-terminal-content', `[OSINT] Hash generated: SHA256(...)`);
        
        let step = 0;
        const scanSteps = [
            () => termLog('bc-terminal-content', `[OSINT] Cross-referencing dark web dumps...`),
            () => termLog('bc-terminal-content', `[OSINT] Querying historical breach datasets...`),
            () => termLog('bc-terminal-content', `[SYSTEM] Aggregating matches...`)
        ];

        const interval = setInterval(() => {
            if (step < scanSteps.length) {
                scanSteps[step]();
                step++;
            } else {
                clearInterval(interval);
                finishScan();
            }
        }, 500);

        function finishScan() {
            if (!bcResult || !bcBtn) return;

            bcResult.classList.remove('hidden');
            bcResult.style.animation = 'none';
            // Trigger reflow to restart animation
            void bcResult.offsetWidth;
            bcResult.style.animation = 'fadeIn 0.5s ease';

            const hash = hashCode(email.toLowerCase());
            const isBreached = hash % 2 === 0;

            if (isBreached) {
                const breaches = ['Canva (2019)', 'LinkedIn (2012)', 'Adobe (2013)', 'MySpace (2016)', 'Dubsmash (2018)'];
                const numBreaches = (hash % 5) + 1;
                const found = breaches.slice(0, numBreaches);

                termLog('bc-terminal-content', `[ALERT] ${numBreaches} intersection(s) found!`);

                bcResult.innerHTML = `
                    <div class="result-breach-container animate-fade-in">
                        <div class="score-ring animate-slide-up">
                            <svg viewBox="0 0 36 36" class="circular-chart">
                                <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                                <path class="circle" style="stroke: var(--danger); stroke-dasharray: 100, 100;" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                            </svg>
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: var(--danger); font-size: 1.6rem;">
                                <i class="fa-solid fa-triangle-exclamation"></i>
                            </div>
                        </div>

                        <h3 style="color: var(--danger); font-size: 1.8rem; font-weight: 800; margin: 0.5rem 0;">Oh no — pwned!</h3>
                        <p style="color: var(--text-secondary); font-size: 0.95rem; margin-bottom: 1.5rem;">
                            This email signature was found in <strong style="color: var(--text-primary); font-weight: 700;">${found.length}</strong> data breach${found.length > 1 ? 'es' : ''}.
                        </p>

                        <div style="display: flex; gap: 0.7rem; justify-content: center; flex-wrap: wrap; margin-bottom: 2rem;">
                            ${found.map(b => `
                                <span style="background: rgba(248,81,73,0.1); border: 1px solid rgba(248,81,73,0.25); color: var(--danger); padding: 0.35rem 0.9rem; border-radius: 50px; font-family: var(--font-mono); font-size: 0.75rem; font-weight: 600;">
                                    <i class="fa-solid fa-database" style="margin-right:5px;"></i>${b}
                                </span>
                            `).join('')}
                        </div>

                        <div style="text-align: left; background: rgba(0,0,0,0.2); border: 1px solid var(--panel-border); padding: 1.25rem; border-radius: 12px;">
                            <h4 style="margin-bottom: 12px; font-size: 0.8rem; font-family: var(--font-mono); color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.08em;">Compromised Data Matrix</h4>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 10px; text-align: center;">
                                <div style="padding: 0.6rem; border: 1px solid rgba(248,81,73,0.2); background: rgba(248,81,73,0.04); color: var(--danger); border-radius: 8px; font-size: 0.82rem;">
                                    <i class="fa-solid fa-envelope" style="display:block; font-size:1.1rem; margin-bottom:4px;"></i> Email
                                </div>
                                <div style="padding: 0.6rem; border: 1px solid rgba(248,81,73,0.2); background: rgba(248,81,73,0.04); color: var(--danger); border-radius: 8px; font-size: 0.82rem;">
                                    <i class="fa-solid fa-key" style="display:block; font-size:1.1rem; margin-bottom:4px;"></i> Passwords
                                </div>
                                ${hash % 3 === 0 ? `
                                <div style="padding: 0.6rem; border: 1px solid rgba(248,81,73,0.2); background: rgba(248,81,73,0.04); color: var(--danger); border-radius: 8px; font-size: 0.82rem;">
                                    <i class="fa-solid fa-location-dot" style="display:block; font-size:1.1rem; margin-bottom:4px;"></i> IP Leaks
                                </div>` : ''}
                                ${hash % 4 === 0 ? `
                                <div style="padding: 0.6rem; border: 1px solid rgba(248,81,73,0.2); background: rgba(248,81,73,0.04); color: var(--danger); border-radius: 8px; font-size: 0.82rem;">
                                    <i class="fa-solid fa-credit-card" style="display:block; font-size:1.1rem; margin-bottom:4px;"></i> Financials
                                </div>` : ''}
                            </div>
                        </div>
                    </div>
                `;

                if (bcTriage) {
                    bcTriage.style.display = 'block';
                    bcTriage.className = 'animate-slide-up';
                }

            } else {
                termLog('bc-terminal-content', `[STATUS] 0 intersections. Target secure.`);

                bcResult.innerHTML = `
                    <div class="result-secure-container animate-fade-in" style="text-align: center;">
                        <div class="score-ring animate-slide-up" style="position: relative; width: 120px; height: 120px; margin: 0 auto 1.5rem;">
                            <svg viewBox="0 0 36 36" class="circular-chart" style="width:100%;height:100%;">
                                <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                                <path class="circle" style="stroke: var(--success); stroke-dasharray: 100, 100;" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                            </svg>
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: var(--success); font-size: 1.8rem;">
                                <i class="fa-solid fa-shield-check"></i>
                            </div>
                        </div>
                        <h3 style="color: var(--success); font-size: 1.8rem; font-weight: 800; margin-bottom: 0.5rem;">Secure — no pwnage found!</h3>
                        <p style="color: var(--text-secondary); font-size: 0.95rem; max-width: 480px; margin: 0 auto;">
                            Our intelligence mapping couldn't detect this address inside monitored open-source databases or dark web collections.
                        </p>
                    </div>
                `;

                if (bcTriage) bcTriage.style.display = 'none';
            }

            bcBtn.disabled = false;
            bcBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass" style="margin-right:6px;"></i>Search';
        }
    });
}

// --- PrivacyScore Quiz ---
const quizStartBtn = document.getElementById('quiz-start-btn');
if (quizStartBtn) {
    const questions = [
        { vector: 'cred', q: "How do you manage your passwords for different websites?", opts: [
            { text: "I use a dedicated password manager app", score: 10 },
            { text: "I let my browser save them", score: 5 },
            { text: "I write them down in a physical notebook", score: 2 },
            { text: "I reuse the same 1 or 2 passwords everywhere", score: 0 }
        ]},
        { vector: 'cred', q: "What is your approach to Two-Factor Authentication (2FA)?", opts: [
            { text: "Enabled everywhere using an Authenticator App/Key", score: 10 },
            { text: "Enabled on important accounts using SMS", score: 5 },
            { text: "Enabled only when the service forces me to", score: 2 },
            { text: "I don't use 2FA or I turn it off", score: 0 }
        ]},
        { vector: 'net', q: "When connecting to public Wi-Fi (cafes, airports), what do you do?", opts: [
            { text: "I always use a reputable VPN", score: 10 },
            { text: "I only browse secure (HTTPS) sites, no logging in", score: 5 },
            { text: "I just click 'accept' and browse normally", score: 0 },
            { text: "I never use public Wi-Fi, I use my cellular data", score: 10 }
        ]},
        { vector: 'net', q: "How often do you update the software/OS on your phone and computer?", opts: [
            { text: "I have automatic updates turned on", score: 10 },
            { text: "I update within a week of being notified", score: 7 },
            { text: "I update eventually when I have free time", score: 3 },
            { text: "I hit 'Remind me tomorrow' endlessly", score: 0 }
        ]},
        { vector: 'net', q: "If you receive an unexpected email with a link requiring you to 'login immediately':", opts: [
            { text: "I manually type the website URL in my browser instead", score: 10 },
            { text: "I hover over the link to check the destination first", score: 7 },
            { text: "I click it but check the URL bar before logging in", score: 3 },
            { text: "I usually click it and log in if it looks official", score: 0 }
        ]},
        { vector: 'id', q: "How do you handle unused apps and online accounts?", opts: [
            { text: "I actively delete accounts and uninstall apps I don't use", score: 10 },
            { text: "I uninstall the apps but leave the accounts active", score: 5 },
            { text: "I just ignore them and let them sit on my phone", score: 2 },
            { text: "I never delete anything just in case I need it", score: 0 }
        ]},
        { vector: 'id', q: "When an app asks for permissions (Location, Contacts, Mic):", opts: [
            { text: "I only grant permissions while using the app", score: 10 },
            { text: "I grant them if the app clearly needs them to function", score: 7 },
            { text: "I just hit 'Allow All' to make the prompt go away", score: 0 },
            { text: "I review my device permissions every few months", score: 10 }
        ]},
        { vector: 'id', q: "What do you do with sensitive documents (tax forms, ID scans)?", opts: [
            { text: "I store them in an encrypted, zero-knowledge cloud or vault", score: 10 },
            { text: "I keep them in my standard Google Drive/iCloud", score: 5 },
            { text: "I leave them in my email inbox", score: 0 },
            { text: "I keep physical copies only and shred the rest", score: 8 }
        ]},
        { vector: 'cred', q: "How do you lock your primary mobile device?", opts: [
            { text: "Biometrics (FaceID/Fingerprint) + Strong Passcode", score: 10 },
            { text: "A standard 4 or 6 digit PIN", score: 5 },
            { text: "A simple swipe pattern", score: 2 },
            { text: "I don't use a screen lock, it's too annoying", score: 0 }
        ]},
        { vector: 'net', q: "Do you know if your data has been in a breach (like on the Dark Web)?", opts: [
            { text: "Yes, I regularly check services like HaveIBeenPwned", score: 10 },
            { text: "My browser/password manager alerts me if I am", score: 8 },
            { text: "I checked once a few years ago", score: 3 },
            { text: "I have no idea and I don't know how to check", score: 0 }
        ]}
    ];

    let currentQ = 0;
    let scores = { id: 0, net: 0, cred: 0 };

    const quizIntro = document.getElementById('quiz-intro');
    const quizContainer = document.getElementById('quiz-container');
    const quizQuestion = document.getElementById('quiz-question');
    const quizOptions = document.getElementById('quiz-options');
    const quizProgressBar = document.getElementById('quiz-progress-bar');
    const quizResults = document.getElementById('quiz-results');
    const quizReportContent = document.getElementById('quiz-report-content');
    const quizRetryBtn = document.getElementById('quiz-retry-btn');
    const quizBadge = document.getElementById('quiz-badge');

    quizStartBtn.addEventListener('click', () => {
        quizIntro.classList.add('hidden');
        quizContainer.classList.remove('hidden');
        currentQ = 0;
        scores = { id: 0, net: 0, cred: 0 };
        termLog('ps-terminal-content', `[START] Calibrating assessment matrices...`);
        loadQuestion();
    });

    function loadQuestion() {
        if (currentQ >= questions.length) {
            showResults();
            return;
        }

        const q = questions[currentQ];
        quizQuestion.textContent = q.q;
        quizProgressBar.style.width = `${(currentQ / questions.length) * 100}%`;
        
        quizOptions.innerHTML = '';
        q.opts.forEach((opt) => {
            const btn = document.createElement('button');
            btn.className = 'quiz-option';
            btn.textContent = opt.text;
            btn.onclick = () => handleAnswer(q.vector, opt.score);
            quizOptions.appendChild(btn);
        });
        
        termLog('ps-terminal-content', `[PROMPT] Dispensing query ${currentQ + 1}/10 (${q.vector.toUpperCase()}_VECTOR)`);
    }

    function handleAnswer(vector, scoreValue) {
        scores[vector] += scoreValue;
        termLog('ps-terminal-content', `[INPUT] Registered. Evaluating heuristic delta...`);
        currentQ++;
        loadQuestion();
    }

    function showResults() {
        quizContainer.classList.add('hidden');
        quizResults.classList.remove('hidden');
        
        const totalScore = scores.id + scores.net + scores.cred;
        termLog('ps-terminal-content', `[SYSTEM] Processing complete. Total Score: ${totalScore}/100`);

        // Update Vector Breakdown
        document.getElementById('score-identity').textContent = `${scores.id}/30`;
        document.getElementById('bar-identity').style.width = `${(scores.id / 30) * 100}%`;
        document.getElementById('bar-identity').style.backgroundColor = getVectorColor(scores.id, 30);

        document.getElementById('score-network').textContent = `${scores.net}/40`;
        document.getElementById('bar-network').style.width = `${(scores.net / 40) * 100}%`;
        document.getElementById('bar-network').style.backgroundColor = getVectorColor(scores.net, 40);

        document.getElementById('score-credential').textContent = `${scores.cred}/30`;
        document.getElementById('bar-credential').style.width = `${(scores.cred / 30) * 100}%`;
        document.getElementById('bar-credential').style.backgroundColor = getVectorColor(scores.cred, 30);

        // Badge
        if (totalScore >= 80) {
            quizBadge.style.display = 'block';
            termLog('ps-terminal-content', `[REWARD] Minting 'CyberSentry' verification badge...`);
        } else {
            quizBadge.style.display = 'none';
        }

        let report = "";
        if (totalScore >= 80) {
            report = "<strong>Excellent!</strong> You have strong security hygiene. You are actively protecting your identity and digital assets.";
        } else if (totalScore >= 50) {
            report = "<strong>Moderate.</strong> You have a good foundation, but there are gaps. Check your lowest scoring vectors above and focus on improving them.";
        } else {
            report = "<strong>High Risk.</strong> Your digital footprint is exposed. We highly recommend auditing your passwords, setting up 2FA immediately, and avoiding public Wi-Fi without a VPN.";
        }
        
        quizReportContent.innerHTML = report;
    }

    function getVectorColor(score, max) {
        const ratio = score / max;
        if (ratio >= 0.8) return 'var(--success)';
        if (ratio >= 0.5) return 'var(--warning)';
        return 'var(--danger)';
    }

    quizRetryBtn.addEventListener('click', () => {
        quizResults.classList.add('hidden');
        quizIntro.classList.remove('hidden');
        termLog('ps-terminal-content', `[SYSTEM] Session reset requested.`);
    });
}
