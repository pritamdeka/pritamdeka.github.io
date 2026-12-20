// ===== Privacy-Safe Analytics =====
function trackEvent(name, data = {}) {
  try {
    if (window.umami && typeof window.umami.track === 'function') {
      const rawPage = location.pathname === '/' ? 'index' : location.pathname.replace(/^\/|\/$/g, '');
      window.umami.track(name, {
        page: rawPage.replace(/\.html$/, '') || 'index',
        ...data,
      });
    }
  } catch (_) {
    // Analytics must never interrupt the visitor experience.
  }
}

function lengthBucket(length) {
  if (length <= 3) return '2-3';
  if (length <= 7) return '4-7';
  if (length <= 15) return '8-15';
  return '16+';
}

function latencyBucket(ms) {
  if (ms < 1000) return '<1s';
  if (ms < 3000) return '1-3s';
  if (ms < 7000) return '3-7s';
  return '7s+';
}

// ===== Theme Toggle =====
const themeToggle = document.getElementById('theme-toggle');
const themeActionButtons = document.querySelectorAll('[data-theme-action]');
const body = document.body;

function syncThemeUI() {
  const isDark = body.classList.contains('dark-mode');
  const actionLabel = isDark ? 'Light mode' : 'Dark mode';
  const actionIcon = isDark ? 'fa-sun' : 'fa-moon';

  if (themeToggle) {
    themeToggle.innerHTML = `<i class="fas ${actionIcon}"></i>`;
    themeToggle.setAttribute('aria-label', `Switch to ${actionLabel.toLowerCase()}`);
    themeToggle.title = `Switch to ${actionLabel.toLowerCase()}`;
  }

  themeActionButtons.forEach((button) => {
    button.innerHTML = button.classList.contains('appbar-theme-toggle')
      ? `<i class="fas ${actionIcon}"></i>`
      : `<i class="fas ${actionIcon}"></i> ${actionLabel}`;
    button.setAttribute('aria-label', `Switch to ${actionLabel.toLowerCase()}`);
    button.title = `Switch to ${actionLabel.toLowerCase()}`;
  });
}

function setTheme(theme, source = 'unknown', shouldTrack = true) {
  const nextTheme = theme === 'dark' ? 'dark' : 'light';
  body.classList.toggle('dark-mode', nextTheme === 'dark');
  body.classList.toggle('light-mode', nextTheme === 'light');
  localStorage.setItem('theme', nextTheme);
  syncThemeUI();
  if (shouldTrack) trackEvent('theme_change', { theme: nextTheme, source });
}

setTheme(localStorage.getItem('theme') || 'light', 'saved', false);

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    setTheme(body.classList.contains('dark-mode') ? 'light' : 'dark', 'desktop');
  });
}

themeActionButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const menuToggle = document.getElementById('appmenu-toggle');
    if (menuToggle) menuToggle.checked = false;
    setTheme(body.classList.contains('dark-mode') ? 'light' : 'dark', 'mobile');
  });
});

// ===== Mobile Menu Toggle =====
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mainNav = document.getElementById('main-nav');

if (mobileMenuBtn && mainNav) {
  mobileMenuBtn.addEventListener('click', () => {
    mainNav.classList.toggle('active');
    const icon = mobileMenuBtn.querySelector('i');
    if (mainNav.classList.contains('active')) {
      icon.classList.remove('fa-bars');
      icon.classList.add('fa-times');
    } else {
      icon.classList.remove('fa-times');
      icon.classList.add('fa-bars');
    }
  });
}

// ===== Scroll Progress Bar =====
const scrollProgress = document.getElementById('scroll-progress');
const backToTop = document.getElementById('back-to-top');
let scrollUpdatePending = false;
let backToTopVisible = false;
let cachedChatFab = null;

function updateScrollUI() {
  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
  const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;

  if (scrollProgress) {
    const progress = scrollHeight > 0 ? Math.min(1, Math.max(0, scrollTop / scrollHeight)) : 0;
    scrollProgress.style.transform = `scaleX(${progress})`;
  }

  const shouldShowBackToTop = window.scrollY > 500;
  if (shouldShowBackToTop !== backToTopVisible) {
    backToTopVisible = shouldShowBackToTop;
    if (backToTop) backToTop.classList.toggle('visible', shouldShowBackToTop);
    cachedChatFab = cachedChatFab || document.querySelector('.chat-fab');
    if (cachedChatFab) cachedChatFab.classList.toggle('shifted', shouldShowBackToTop);
  }

  scrollUpdatePending = false;
}

function requestScrollUIUpdate() {
  if (scrollUpdatePending) return;
  scrollUpdatePending = true;
  requestAnimationFrame(updateScrollUI);
}

window.addEventListener('scroll', requestScrollUIUpdate, { passive: true });
requestScrollUIUpdate();

if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ===== Search Functionality =====
const searchToggle = document.getElementById('search-toggle');
const searchContainer = document.getElementById('search-container');
const searchInput = document.getElementById('search-input');
const searchClose = document.getElementById('search-close');
const searchResults = document.getElementById('search-results');

if (searchToggle) {
  searchToggle.addEventListener('click', (event) => {
    searchContainer.classList.toggle('active');
    if (searchContainer.classList.contains('active')) {
      searchInput.focus();
      trackEvent('search_open', { source: event.isTrusted ? 'desktop' : 'mobile' });
    } else {
      trackEvent('search_close', { source: event.isTrusted ? 'desktop' : 'mobile' });
    }
  });
}

if (searchClose) {
  searchClose.addEventListener('click', () => {
    searchContainer.classList.remove('active');
    searchResults.classList.remove('active');
    searchInput.value = '';
    trackEvent('search_close', { source: 'close_button' });
  });
}

// Search data
const searchData = [
  { title: 'Natural Language Processing', type: 'Research Interest', section: 'interests' },
  { title: 'Large Language Models', type: 'Research Interest', section: 'interests' },
  { title: 'Vision-Language Models', type: 'Research Interest', section: 'interests' },
  { title: 'Information Extraction', type: 'Research Interest', section: 'interests' },
  { title: 'AI for Cybersecurity', type: 'Research Interest', section: 'interests' },
  { title: 'Python', type: 'Skill', section: 'skills' },
  { title: 'NLP', type: 'Skill', section: 'skills' },
  { title: 'LLM/VLM', type: 'Skill', section: 'skills' },
  { title: 'C++', type: 'Skill', section: 'skills' },
  { title: 'AI Engineer, AICC', type: 'Experience', section: 'experience' },
  { title: 'Research Fellow', type: 'Experience', section: 'experience' },
  { title: 'Queen\'s University Belfast', type: 'Experience', section: 'experience' },
  { title: 'University of Southampton', type: 'Experience', section: 'experience' },
  { title: 'PhD', type: 'Education', section: 'about' },
  { title: 'Spasht Health', type: 'Project', section: 'projects' },
  { title: 'Krevoh (web + Android app)', type: 'Project', section: 'projects' },
  { title: 'Khyontek AI', type: 'Experience', section: 'experience' },
  { title: 'Publications', type: 'Navigation', href: '/papers' },
  { title: 'Activities', type: 'Navigation', href: '/activities' },
  { title: 'Education', type: 'Navigation', href: '/education' },
  { title: 'Research Impact Dashboard', type: 'Navigation', href: '/analytics' },
];

let searchTrackTimer;
if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    
    if (query.length < 2) {
      searchResults.classList.remove('active');
      return;
    }
    
    const results = searchData.filter(item => 
      item.title.toLowerCase().includes(query) ||
      item.type.toLowerCase().includes(query)
    );
    
    if (results.length > 0) {
      searchResults.innerHTML = results.map(item => `
        <div class="search-result-item" onclick="navigateTo('${item.section || item.href}')">
          <h4>${item.title}</h4>
          <p>${item.type}</p>
        </div>
      `).join('');
      searchResults.classList.add('active');
    } else {
      searchResults.innerHTML = '<div class="search-result-item"><p>No results found</p></div>';
      searchResults.classList.add('active');
    }

    clearTimeout(searchTrackTimer);
    searchTrackTimer = setTimeout(() => {
      trackEvent('search_results', {
        length_bucket: lengthBucket(query.length),
        result_count: results.length,
      });
    }, 350);
  });
}

function navigateTo(target) {
  const selectedItem = searchData.find(item => (item.section || item.href) === target);
  trackEvent('search_result_select', {
    destination_type: selectedItem ? selectedItem.type : 'unknown',
    destination_kind: target.startsWith('/') || target.endsWith('.html') ? 'page' : 'section',
  });
  if (target.startsWith('http') || target.startsWith('/') || target.endsWith('.html')) {
    window.location.href = target;
  } else {
    const element = document.getElementById(target);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      searchContainer.classList.remove('active');
      searchResults.classList.remove('active');
    }
  }
}

// ===== Copy Email Button =====
const copyEmailBtn = document.getElementById('copy-email-btn');
const emailText = document.getElementById('email-text');
const copyToast = document.getElementById('copy-toast');

if (copyEmailBtn && emailText) {
  copyEmailBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailText.textContent);
      copyToast.classList.add('show');
      setTimeout(() => {
        copyToast.classList.remove('show');
      }, 2000);
    } catch (err) {
      console.error('Failed to copy email');
    }
  });
}


// ===== Academic Journey Map =====
const journeyData = [
  {
    location: 'Belfast',
    country: 'UK 🇬🇧',
    role: 'AI Engineer, AICC',
    period: 'Nov 2026 – Present',
    description: 'AI consultancy, research and hands-on delivery for SMEs at the AI Collaboration Centre (Queen\'s University Belfast).',
    icon: 'fa-briefcase'
  },
  {
    location: 'Belfast',
    country: 'UK 🇬🇧',
    role: 'Research Fellow (AI)',
    period: 'May 2024 – Nov 2026',
    description: 'Focusing on AI for corporate document understanding with LLMs and VLMs.',
    icon: 'fa-briefcase'
  },
  {
    location: 'Belfast',
    country: 'UK 🇬🇧',
    role: 'PhD, Computer Science',
    period: 'Oct 2019 – Dec 2024',
    description: 'Thesis on evidence-based verification of online health-related content.',
    icon: 'fa-graduation-cap'
  },
  {
    location: 'Southampton',
    country: 'UK 🇬🇧',
    role: 'Senior Research Assistant (AI-Security)',
    period: 'Jul 2023 – Jan 2024',
    description: 'Led team creating NER dataset for cyber-attack attribution.',
    icon: 'fa-shield-alt'
  },
  {
    location: 'Tezpur',
    country: 'India 🇮🇳',
    role: 'MTech, Information Technology',
    period: 'Jun 2014 – Jul 2016',
    description: 'Probabilistic modeling of language competition and extinction.',
    icon: 'fa-graduation-cap'
  },
  {
    location: 'Guwahati',
    country: 'India 🇮🇳',
    role: 'BE, Computer Science',
    period: 'Jun 2009 – Jul 2013',
    description: 'Developed Android notepad application with reminder features.',
    icon: 'fa-graduation-cap'
  },
  {
    location: 'Assam',
    country: 'India 🇮🇳',
    role: 'Lecturer',
    period: 'Aug 2018 – Sep 2019',
    description: 'Taught Python, C++, Data Structures, and Algorithms.',
    icon: 'fa-chalkboard-teacher'
  }
];

const mapContainer = document.getElementById('map-container');

if (mapContainer) {
  mapContainer.innerHTML = journeyData.map(item => `
    <div class="journey-item">
      <div class="journey-pin">
        <i class="fas ${item.icon}"></i>
      </div>
      <div class="journey-card">
        <div class="journey-location">
          <span class="location-name">${item.location}</span>
          <span class="location-country">${item.country}</span>
        </div>
        <div class="journey-role">${item.role}</div>
        <span class="journey-period">${item.period}</span>
        <p class="journey-description">${item.description}</p>
      </div>
    </div>
  `).join('');
}

// ===== View Counter =====
const viewCountEl = document.getElementById('view-count');

async function updateViewCounter() {
 if (!viewCountEl) return;
 
 try {
   const response = await fetchWithTimeout('https://api.countapi.xyz/hit/pritamdeka-homepage/visits', 4500);
   const data = await response.json();
   viewCountEl.classList.remove('skeleton');
   whenVisible(viewCountEl, () => animateCounter(viewCountEl, data.value));
 } catch (error) {
   // countapi.xyz is frequently down — show a graceful fallback instead of a fake number
   viewCountEl.classList.remove('skeleton');
   viewCountEl.textContent = '—';
   viewCountEl.title = 'View counter unavailable';
 }
}

updateViewCounter();

// ===== Auto-update Year and Timestamp =====
const currentYearEl = document.getElementById('current-year');
if (currentYearEl) {
  currentYearEl.textContent = new Date().getFullYear();
}

const lastUpdatedEl = document.getElementById('last-updated');
if (lastUpdatedEl) {
  const now = new Date();
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  lastUpdatedEl.textContent = now.toLocaleDateString('en-GB', options);
}

// ===== Hero Typewriter Rotator =====
const heroTy = document.getElementById('hero-ty');
if (heroTy) {
  const roles = [
    'AI Engineer',
    'LLMs & Agentic AI',
    'Multimodal & Vision-Language AI',
    'Document Intelligence',
    'AI Engineer, AICC · QUB'
  ];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) {
    heroTy.textContent = roles[0];
  } else {
    let r = 0, c = 0, deleting = false;
    (function tick() {
      const word = roles[r];
      if (deleting) {
        heroTy.textContent = word.slice(0, --c);
      } else {
        heroTy.textContent = word.slice(0, ++c);
      }
      let delay = deleting ? 45 : 90;
      if (!deleting && c === word.length) {
        delay = 1800;
        deleting = true;
      } else if (deleting && c === 0) {
        deleting = false;
        r = (r + 1) % roles.length;
        delay = 350;
      }
      setTimeout(tick, delay);
    })();
  }
}

// ===== Animated Count-Up =====
function animateCounter(el, target, duration = 1200) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) {
    el.textContent = target.toLocaleString();
    return;
  }
  const start = performance.now();
  function frame(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString();
    if (p < 1) requestAnimationFrame(frame);
    else el.textContent = target.toLocaleString();
  }
  requestAnimationFrame(frame);
}

function whenVisible(el, cb) {
  if (!el) return;
  if (el.getBoundingClientRect().top < window.innerHeight && el.getBoundingClientRect().bottom > 0) {
    cb();
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { obs.disconnect(); cb(); }
  }, { threshold: 0.3 });
  obs.observe(el);
}

// ===== Dynamic Stats Fetcher =====
async function fetchDynamicStats() {
  const paperCountEl = document.getElementById('paper-count');
  const citationCountEl = document.getElementById('citation-count');
  const phCitationsEl = document.getElementById('ph-citations');
  
  try {
    const response = await fetch('/citations.json');
    const data = await response.json();
    
    if (paperCountEl) {
      paperCountEl.textContent = data.papers + '+';
    }
    
    if (citationCountEl) {
      citationCountEl.classList.remove('skeleton');
      whenVisible(citationCountEl, () => animateCounter(citationCountEl, data.citations));
      citationCountEl.title = `Updated: ${new Date(data.updated).toLocaleDateString()}`;
    }

    if (phCitationsEl) {
      whenVisible(phCitationsEl, () => animateCounter(phCitationsEl, data.citations));
    }
  } catch (error) {
    console.error('Stats fetch error:', error);
    if (paperCountEl) paperCountEl.textContent = '10+';
    if (citationCountEl) {
      citationCountEl.classList.remove('skeleton');
      citationCountEl.textContent = '174';
    }
  }
}

// ===== Citation Growth Sparkline =====
async function renderCitationSparkline() {
  const spark = document.getElementById('citation-spark');
  const svg = document.getElementById('spark-svg');
  if (!spark || !svg) return;
  try {
    const res = await fetch('/citations-history.json');
    const history = await res.json();
    if (!Array.isArray(history) || history.length < 2) return;
    const pts = history.map(h => h.citations);
    const min = Math.min(...pts), max = Math.max(...pts);
    const range = (max - min) || 1;
    const W = 120, H = 32, pad = 3;
    const x = (i) => pad + (i / (pts.length - 1)) * (W - 2 * pad);
    const y = (v) => H - pad - ((v - min) / range) * (H - 2 * pad);
    const line = pts.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const area = `${line} L ${x(pts.length - 1).toFixed(1)} ${H} L ${x(0).toFixed(1)} ${H} Z`;
    svg.innerHTML = `
      <defs><linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--accent)"/>
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
      </linearGradient></defs>
      <path class="spark-area" d="${area}"/>
      <path class="spark-line" d="${line}"/>
    `;
    spark.hidden = false;
  } catch (e) {
    // No history yet — silently hide the widget
  }
}
renderCitationSparkline();

// ===== HuggingFace Stats =====
async function fetchHuggingFaceStats() {
  const hfDownloadsEl = document.getElementById('hf-downloads');
  const hfModelsEl = document.getElementById('hf-models');
  const osModelsEl = document.getElementById('os-models');
  
  if (!hfDownloadsEl && !hfModelsEl && !osModelsEl) return;
  
  try {
    const hfUsername = 'pritamdeka';
    const response = await fetchWithTimeout(`https://huggingface.co/api/models?author=${hfUsername}`, 5000);
    const models = await response.json();
    
    const totalDownloads = models.reduce((sum, model) => {
      return sum + (model.downloads || 0);
    }, 0);
    
    const totalModels = models.length;
    
    if (hfDownloadsEl) {
      hfDownloadsEl.classList.remove('skeleton');
      whenVisible(hfDownloadsEl, () => animateCounter(hfDownloadsEl, totalDownloads));
    }
    
    if (hfModelsEl) {
      hfModelsEl.classList.remove('skeleton');
      whenVisible(hfModelsEl, () => animateCounter(hfModelsEl, totalModels));
    }

    if (osModelsEl) {
      whenVisible(osModelsEl, () => animateCounter(osModelsEl, totalModels));
    }
  } catch (error) {
    if (hfDownloadsEl) {
      hfDownloadsEl.classList.remove('skeleton');
      hfDownloadsEl.textContent = '—';
      hfDownloadsEl.title = 'HuggingFace API unavailable';
    }
    if (hfModelsEl) {
      hfModelsEl.classList.remove('skeleton');
      hfModelsEl.textContent = '—';
      hfModelsEl.title = 'HuggingFace API unavailable';
    }
    if (osModelsEl) { osModelsEl.textContent = '50+'; }
    console.log('HuggingFace API unavailable');
  }
}

function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
}

// Run both functions
fetchDynamicStats();
fetchHuggingFaceStats();

// ===== Typing Animation =====
// Animation runs automatically via CSS, no JS needed for basic effect
// Just ensure the element has text content in HTML

// ===== Contact Form Handler =====
const contactForm = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(contactForm);
    
    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      });
      
      if (response.ok) {
        formStatus.textContent = '✅ Message sent successfully!';
        formStatus.className = 'success';
        contactForm.reset();
        trackEvent('contact_form_submit', { outcome: 'success' });
      } else {
        formStatus.textContent = '❌ Something went wrong. Please email me directly.';
        formStatus.className = 'error';
        trackEvent('contact_form_submit', { outcome: 'service_error' });
      }
    } catch (error) {
      formStatus.textContent = '❌ Network error. Please email me directly.';
      formStatus.className = 'error';
      trackEvent('contact_form_submit', { outcome: 'network_error' });
    }
    
    setTimeout(() => { formStatus.style.display = 'none'; }, 5000);
  });
}

// ===== Smooth Scroll =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href !== '#' && document.querySelector(href)) {
      e.preventDefault();
      document.querySelector(href).scrollIntoView({ behavior: 'smooth' });
      if (mainNav && mainNav.classList.contains('active')) {
        mainNav.classList.remove('active');
      }
    }
  });
});

// ===== Intersection Observer for Animations =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.fade-in').forEach(section => {
  observer.observe(section);
});

// ===== Spotlight Hover (cards) =====
document.querySelectorAll('.spotlight').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
    card.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
  });
});

// ===== Experience Filters =====
const expFilters = document.getElementById('exp-filters');
if (expFilters) {
  expFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    expFilters.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const cat = btn.dataset.cat;
    document.querySelectorAll('#experience .timeline-item').forEach(item => {
      if (cat === 'all' || item.dataset.cat === cat) {
        item.style.display = '';
        item.style.opacity = '1';
      } else {
        item.style.display = 'none';
        item.style.opacity = '0';
      }
    });
  });
}

// ===== Scroll-Spy Nav (index only) =====
(function setupScrollSpy() {
  const isIndex = /index\.html$|\/$/.test(location.pathname);
  if (!isIndex) return;
  const navLinks = document.querySelectorAll('#main-nav a[href^="#"]');
  if (!navLinks.length) return;
  const sections = [];
  navLinks.forEach(a => {
    const id = a.getAttribute('href').slice(1);
    const sec = document.getElementById(id);
    if (sec) sections.push({ link: a, el: sec });
  });
  if (!sections.length) return;
  const spy = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        sections.forEach(s => s.link.classList.remove('spy-active'));
        const match = sections.find(s => s.el === entry.target);
        if (match) match.link.classList.add('spy-active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s.el));
})();

// ===== Console Easter Egg =====
console.log('%c👋 Hello, fellow developer!', 'font-size: 20px; color: #667eea; font-weight: bold;');
console.log('%cCheck out my GitHub: https://github.com/pritamdeka', 'font-size: 12px; color: #888;');

// ===== Research Topic Network =====
const networkContainer = document.getElementById('research-network');

if (networkContainer) {
 // Define nodes (topics and papers)
 const nodes = [
  // Core Research Areas (Blue)
  { id: 1, label: 'NLP', group: 'core', value: 25 },
  { id: 2, label: 'LLMs', group: 'core', value: 20 },
  { id: 3, label: 'VLMs', group: 'core', value: 18 },
  { id: 4, label: 'Information Extraction', group: 'core', value: 22 },
  
  // Applications (Green)
  { id: 5, label: 'Fact Checking', group: 'application', value: 15 },
  { id: 6, label: 'Healthcare AI', group: 'application', value: 18 },
  { id: 7, label: 'Process Mining', group: 'application', value: 12 },
  { id: 8, label: 'Document Understanding', group: 'application', value: 16 },
  
  // Methods (Orange)
  { id: 9, label: 'BERT', group: 'method', value: 14 },
  { id: 10, label: 'Transformers', group: 'method', value: 16 },
  { id: 11, label: 'Prompt Engineering', group: 'method', value: 13 },
  { id: 12, label: 'Fine-tuning', group: 'method', value: 12 },
  
   // Domains (Purple)
   { id: 13, label: 'Cybersecurity', group: 'domain', value: 10 },
   { id: 14, label: 'Business Process', group: 'domain', value: 11 },
   { id: 15, label: 'Social Media', group: 'domain', value: 9 },
   { id: 16, label: 'Scientific Literature', group: 'domain', value: 8 },
   
   // Collaborators (Pink)
   { id: 20, label: 'Anna Jurek-Loughrey\n(QUB)', group: 'collab', value: 16 },
   { id: 21, label: 'Barry Devereux\n(QUB)', group: 'collab', value: 13 },
   { id: 22, label: 'Deepak P\n(QUB/IIT-M)', group: 'collab', value: 11 },
   { id: 23, label: 'Erisa Karafili\n(Southampton)', group: 'collab', value: 11 },
   { id: 24, label: 'Nayan J. Kalita', group: 'collab', value: 8 },
   { id: 25, label: 'Ashwathy T Revi\n(Southampton)', group: 'collab', value: 8 },
  ];
 
 // Define edges (connections)
 const edges = [
  // NLP connects to everything
  { from: 1, to: 2 },
  { from: 1, to: 3 },
  { from: 1, to: 4 },
  { from: 1, to: 5 },
  { from: 1, to: 6 },
  
  // LLMs/VLMs to applications
  { from: 2, to: 5 },
  { from: 2, to: 6 },
  { from: 2, to: 7 },
  { from: 2, to: 8 },
  { from: 3, to: 7 },
  { from: 3, to: 8 },
  
  // Information Extraction to applications
  { from: 4, to: 5 },
  { from: 4, to: 6 },
  { from: 4, to: 8 },
  { from: 4, to: 13 },
  
  // Methods to core research
  { from: 9, to: 1 },
  { from: 9, to: 5 },
  { from: 9, to: 6 },
  { from: 10, to: 2 },
  { from: 10, to: 3 },
  { from: 11, to: 2 },
  { from: 11, to: 8 },
  { from: 12, to: 2 },
  { from: 12, to: 3 },
  
   // Domains to applications
   { from: 13, to: 4 },
   { from: 13, to: 9 },
   { from: 14, to: 7 },
   { from: 14, to: 8 },
   { from: 15, to: 5 },
   { from: 15, to: 1 },
   { from: 16, to: 6 },
   
   // Collaborators to their research areas
   { from: 20, to: 1, dashes: true },
   { from: 20, to: 5, dashes: true },
   { from: 20, to: 6, dashes: true },
   { from: 21, to: 3, dashes: true },
   { from: 21, to: 7, dashes: true },
   { from: 21, to: 8, dashes: true },
   { from: 22, to: 5, dashes: true },
   { from: 22, to: 6, dashes: true },
   { from: 23, to: 13, dashes: true },
   { from: 23, to: 4, dashes: true },
   { from: 24, to: 15, dashes: true },
   { from: 24, to: 1, dashes: true },
   { from: 25, to: 5, dashes: true },
  ];
 
 // Create data arrays
 const data = {
  nodes: new vis.DataSet(nodes),
  edges: new vis.DataSet(edges)
 };
 
  // Options for styling
  const options = {
   nodes: {
    shape: 'dot',
    font: {
     size: 14,
     color: '#1a1d3a',
     face: 'Inter, Segoe UI, sans-serif',
     multi: 'html'
    },
    borderWidth: 2,
    shadow: true
   },
   edges: {
    width: 1.5,
    color: { color: '#e6e8f5', highlight: '#5b6ef5' },
    smooth: { type: 'continuous' }
   },
   groups: {
    core: {
     color: { background: '#5b6ef5', border: '#4456e8' },
     label: { bold: true }
    },
    application: {
     color: { background: '#10b981', border: '#059669' }
    },
    method: {
     color: { background: '#f59e0b', border: '#d97706' }
    },
    domain: {
     color: { background: '#8b5cf6', border: '#7c3aed' }
    },
    collab: {
     color: { background: '#ec4899', border: '#db2777' },
     shape: 'star',
     size: 18
    }
   },
   physics: {
    enabled: true,
    barnesHut: {
     gravitationalConstant: -3500,
     centralGravity: 0.25,
     springLength: 110,
     springConstant: 0.04,
     damping: 0.12
    },
    stabilization: { iterations: 200 }
   },
   interaction: {
   hover: true,
   tooltipDelay: 200,
   zoomView: true,
   dragNodes: true
  }
 };
 
 // Initialize network
 const network = new vis.Network(networkContainer, data, options);
 
  // Add click event to show paper links
  network.on('click', function(params) {
   if (params.nodes.length > 0) {
    const nodeId = params.nodes[0];
    const node = nodes.find(n => n.id === nodeId);
    console.log('Clicked:', node.label);
    // Could open papers filtered by topic here
   }
  });
}

// ===== Command Palette (Ctrl/Cmd+K) =====
(function setupCommandPalette() {
  const palette = document.createElement('div');
  palette.className = 'cmd-palette';
  palette.id = 'cmd-palette';
  palette.innerHTML = `
    <div class="cmd-box" role="dialog" aria-label="Command palette">
      <div class="cmd-input-wrap">
        <i class="fas fa-search"></i>
        <input type="text" class="cmd-input" id="cmd-input" placeholder="Type a command or search…" autocomplete="off" spellcheck="false">
        <span class="cmd-kbd">esc</span>
      </div>
      <div class="cmd-results" id="cmd-results"></div>
      <div class="cmd-footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate · <kbd>↵</kbd> select</span>
        <span>Press <kbd>Ctrl</kbd>+<kbd>K</kbd> anytime</span>
      </div>
    </div>`;
  document.body.appendChild(palette);

  const input = document.getElementById('cmd-input');
  const results = document.getElementById('cmd-results');
  let commands = [];
  let selected = 0;

  function isIndex() { return location.pathname === '/' || /\/index(?:\.html)?$/.test(location.pathname); }

  function buildCommands() {
    const isDark = body.classList.contains('dark-mode');
    const c = [
      { group: 'Navigate', icon: 'fa-user', label: 'Home / About', hint: '/', run: () => go('/') },
      { group: 'Navigate', icon: 'fa-graduation-cap', label: 'Education', hint: '/education', run: () => go('/education') },
      { group: 'Navigate', icon: 'fa-file-alt', label: 'Papers', hint: '/papers', run: () => go('/papers') },
      { group: 'Navigate', icon: 'fa-trophy', label: 'Activities', hint: '/activities', run: () => go('/activities') },
      { group: 'Navigate', icon: 'fa-rss', label: 'Blog', hint: '/blog', run: () => go('/blog') },
      { group: 'Navigate', icon: 'fa-chart-line', label: 'Research Impact', hint: '/analytics', run: () => go('/analytics') },
      {
        group: 'Navigate',
        icon: 'fa-download',
        label: 'Download CV',
        hint: 'PDF',
        run: () => {
          trackEvent('cv_download', { source: 'command_palette' });
          go('/cv/Pritam_Deka_CV.pdf');
        }
      },
      {
        group: 'Action',
        icon: isDark ? 'fa-sun' : 'fa-moon',
        label: isDark ? 'Switch to light mode' : 'Switch to dark mode',
        hint: 'theme',
        run: () => {
          setTheme(isDark ? 'light' : 'dark', 'command_palette');
          closePalette();
        }
      },
    ];
    if (isIndex()) {
      c.push(
        { group: 'Jump to', icon: 'fa-newspaper', label: 'News', run: () => scrollTo('#news') },
        { group: 'Jump to', icon: 'fa-project-diagram', label: 'Research Network', run: () => scrollTo('#research-network-section') },
        { group: 'Jump to', icon: 'fa-map-marked-alt', label: 'Academic Journey', run: () => scrollTo('#journey') },
        { group: 'Jump to', icon: 'fas fa-rocket', label: 'Projects & Demos', run: () => scrollTo('#projects') },
        { group: 'Jump to', icon: 'fa-tools', label: 'Skills', run: () => scrollTo('#skills') },
        { group: 'Jump to', icon: 'fa-briefcase', label: 'Experience', run: () => scrollTo('#experience') },
        { group: 'Jump to', icon: 'fa-paper-plane', label: 'Contact', run: () => scrollTo('#contact') },
      );
    }
    searchData.forEach(item => {
      if (item.href) {
        c.push({ group: 'Search', icon: 'fa-link', label: item.title, hint: item.type, run: () => go(item.href) });
      } else if (item.section) {
        c.push({ group: 'Search', icon: 'fa-search', label: item.title, hint: item.type, run: () => scrollTo('#' + item.section) });
      }
    });
    return c;
  }

  function go(url) { location.href = url; }
  function scrollTo(sel) {
    closePalette();
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function render(list) {
    if (!list.length) {
      results.innerHTML = '<div class="cmd-item" style="cursor:default;color:var(--text-muted)">No matches</div>';
      return;
    }
    results.innerHTML = '';
    let lastGroup = '';
    list.forEach((cmd, i) => {
      if (cmd.group !== lastGroup) {
        const g = document.createElement('div');
        g.className = 'cmd-group';
        g.textContent = cmd.group;
        results.appendChild(g);
        lastGroup = cmd.group;
      }
      const item = document.createElement('div');
      item.className = 'cmd-item' + (i === selected ? ' selected' : '');
      item.innerHTML = `<i class="fas ${cmd.icon}"></i><span>${cmd.label}</span>${cmd.hint ? '<span class="cmd-hint">' + cmd.hint + '</span>' : ''}`;
      item.addEventListener('click', () => { runCommand(cmd); });
      results.appendChild(item);
    });
  }

  function runCommand(command) {
    trackEvent('command_action', {
      group: command.group.toLowerCase().replace(/\s+/g, '_'),
      action: command.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
    });
    command.run();
  }

  function filter(q) {
    if (!q) { selected = 0; return commands; }
    return commands.filter(c => (c.label + ' ' + (c.hint || '') + ' ' + c.group).toLowerCase().includes(q.toLowerCase()));
  }

  function openPalette() {
    commands = buildCommands();
    palette.classList.add('active');
    input.value = '';
    render(filter(''));
    setTimeout(() => input.focus(), 30);
    trackEvent('command_palette_open');
  }

  function closePalette() {
    palette.classList.remove('active');
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette.classList.contains('active') ? closePalette() : openPalette();
      return;
    }
    if (!palette.classList.contains('active')) return;
    if (e.key === 'Escape') { closePalette(); }
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const f = filter(input.value);
      selected = (selected + 1) % f.length;
      render(f);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const f = filter(input.value);
      selected = (selected - 1 + f.length) % f.length;
      render(f);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const f = filter(input.value);
      if (f[selected]) runCommand(f[selected]);
    }
  });

  input.addEventListener('input', () => { selected = 0; render(filter(input.value)); });
  palette.addEventListener('click', (e) => { if (e.target === palette) closePalette(); });
})();

// ===== Service Worker Registration =====
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('SW registration failed:', err);
    });
  });
}

// ===== Fetch with timeout helper =====
function fetchWithTimeout(url, ms, options) {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

// (Mobile tab bar + drawer removed — replaced by app bar + overlay menu in HTML.)

// ===== Scroll Reveal Animations =====
(function setupScrollReveal() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Add .reveal to .fade-in sections (upgrade from the old CSS-only animation)
  document.querySelectorAll('section.fade-in').forEach(s => {
    s.classList.remove('fade-in');
    s.classList.add('reveal');
  });
  if (reduceMotion) {
    document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale').forEach(el => el.classList.add('revealed'));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale').forEach(el => obs.observe(el));
})();

// ===== Page Transitions =====
(function setupPageTransitions() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || link.target === '_blank' || link.hasAttribute('download')) return;
    const currentPath = location.pathname.replace(/\/index(?:\.html)?$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
    const targetPath = new URL(href, location.href).pathname.replace(/\/index(?:\.html)?$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
    const samePage = targetPath === currentPath;
    if (samePage) return;
    if (typeof document.startViewTransition === 'function') {
      // Native View Transitions API (Chrome/Edge)
      // The browser handles the animation automatically
      return;
    }
    // JS fallback: fade out before navigation
    e.preventDefault();
    document.documentElement.classList.add('vt-leaving');
    setTimeout(() => { window.location.href = href; }, 200);
  });
})();

// ===== Chat Widget =====
(function setupChatWidget() {
  // CONFIG: Replace this with your Cloudflare Worker URL after deploying chat-worker.js
  const CHAT_WORKER_URL = 'https://pritam-chat.pritam26491.workers.dev/'; // e.g., 'https://pritam-chat.your-subdomain.workers.dev'

  const fab = document.createElement('button');
  fab.className = 'chat-fab';
  fab.innerHTML = '<i class="fas fa-comments"></i>';
  fab.setAttribute('aria-label', 'Open chat');
  document.body.appendChild(fab);
  cachedChatFab = fab;
  fab.classList.toggle('shifted', window.scrollY > 500);

  const panel = document.createElement('div');
  panel.className = 'chat-panel';
  panel.innerHTML = `
    <div class="chat-header">
      <div class="chat-header-info">
        <i class="fas fa-robot"></i>
        <div>
          <h3>Ask AI about Pritam</h3>
          <span>Powered by Gemma 4 (open model)</span>
        </div>
      </div>
      <button class="chat-close" aria-label="Close chat"><i class="fas fa-times"></i></button>
    </div>
    <div class="chat-messages" id="chat-messages">
      <div class="chat-msg bot">Hi! I'm an AI assistant that can answer questions about Dr. Pritam Deka's research, publications, experience and projects. How can I help?</div>
    </div>
    <div class="chat-quick-replies" id="chat-quick">
      <button class="chat-quick" data-q="What is your research area?">Research areas</button>
      <button class="chat-quick" data-q="Show me your papers">Show papers</button>
      <button class="chat-quick" data-q="Tell me about Khyontek AI">Khyontek AI</button>
      <button class="chat-quick" data-q="What models have you published on HuggingFace?">HuggingFace models</button>
    </div>
    <div class="chat-input-bar">
      <input type="text" class="chat-input" id="chat-input" placeholder="Type your question..." autocomplete="off">
      <button class="chat-send" id="chat-send"><i class="fas fa-paper-plane"></i></button>
    </div>`;
  document.body.appendChild(panel);

  const messages = document.getElementById('chat-messages');
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send');
  const closeBtn = panel.querySelector('.chat-close');
  let history = [];

  function toggle(source = 'button') {
    panel.classList.toggle('active');
    fab.classList.toggle('hidden');
    const isOpen = panel.classList.contains('active');
    if (isOpen) input.focus();
    trackEvent(isOpen ? 'chat_open' : 'chat_close', { source });
  }
  fab.addEventListener('click', () => toggle('floating_button'));
  closeBtn.addEventListener('click', () => toggle('close_button'));

  function addMsg(text, type) {
    const div = document.createElement('div');
    div.className = 'chat-msg ' + type;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  function addTyping() {
    const div = document.createElement('div');
    div.className = 'chat-typing';
    div.id = 'chat-typing-indicator';
    div.innerHTML = '<span></span><span></span><span></span>';
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }
  function removeTyping() {
    const t = document.getElementById('chat-typing-indicator');
    if (t) t.remove();
  }

  async function send(msg, source = 'typed') {
    if (!msg.trim()) return;
    addMsg(msg, 'user');
    input.value = '';
    history.push({ role: 'user', text: msg });
    trackEvent('chat_question', {
      source,
      length_bucket: lengthBucket(msg.trim().length),
    });

    if (!CHAT_WORKER_URL) {
      addMsg("I'm not connected to the AI service yet. Please email contact@pritamdeka.com or check back after the chat proxy is deployed.", 'error');
      trackEvent('chat_response', { outcome: 'not_configured', latency_bucket: '<1s' });
      return;
    }

    addTyping();
    const startedAt = Date.now();
    try {
      const res = await fetchWithTimeout(
        CHAT_WORKER_URL,
        30000, // the worker may try a fallback model, so allow more than one Gemini round trip
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg, history: history.slice(-4) }),
        }
      );
      const data = await res.json();
      removeTyping();
      if (data.reply) {
        addMsg(data.reply, 'bot');
        history.push({ role: 'bot', text: data.reply });
        trackEvent('chat_response', {
          outcome: 'success',
          latency_bucket: latencyBucket(Date.now() - startedAt),
        });
      } else if (data.error) {
        addMsg(data.error, 'error');
        trackEvent('chat_response', {
          outcome: 'service_error',
          latency_bucket: latencyBucket(Date.now() - startedAt),
        });
      } else {
        addMsg("Sorry, I couldn't generate a response. Please try again.", 'error');
        trackEvent('chat_response', {
          outcome: 'empty_response',
          latency_bucket: latencyBucket(Date.now() - startedAt),
        });
      }
    } catch (err) {
      removeTyping();
      const timedOut = err && err.message === 'timeout';
      addMsg(timedOut
        ? "The assistant is taking too long to answer. Please try again, or email contact@pritamdeka.com."
        : "Connection error. Please email contact@pritamdeka.com directly.", 'error');
      trackEvent('chat_response', {
        outcome: timedOut ? 'timeout' : 'network_error',
        latency_bucket: latencyBucket(Date.now() - startedAt),
      });
    }
  }

  sendBtn.addEventListener('click', () => send(input.value, 'typed'));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(input.value, 'typed'); });
  document.querySelectorAll('.chat-quick').forEach(btn => {
    btn.addEventListener('click', () => {
      trackEvent('chat_quick_reply', {
        category: btn.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      });
      send(btn.dataset.q, 'quick_reply');
    });
  });
})();

// ===== Blog Share Bar =====
// Shared by blog.html (rendered posts) and the static blog/<slug>.html pages.
if (navigator.share) document.documentElement.classList.add('can-share');

window.buildShareBar = function(url, title) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const attr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const link = (href, icon, label) =>
    `<a class="blog-share-btn" target="_blank" rel="noopener noreferrer" href="${href}"><i class="${icon}"></i> ${label}</a>`;
  return `<div class="blog-share" aria-label="Share this post">
    <span class="blog-share-label"><i class="fas fa-share-nodes"></i> Share</span>
    <button type="button" class="blog-share-btn blog-share-native" data-share="native" data-url="${attr(url)}" data-title="${attr(title)}"><i class="fas fa-arrow-up-from-bracket"></i> Share…</button>
    ${link(`https://www.linkedin.com/sharing/share-offsite/?url=${u}`, 'fab fa-linkedin', 'LinkedIn')}
    ${link(`https://twitter.com/intent/tweet?text=${t}&url=${u}`, 'fab fa-x-twitter', 'X')}
    ${link(`https://bsky.app/intent/compose?text=${t}%20${u}`, 'fas fa-cloud', 'Bluesky')}
    ${link(`https://wa.me/?text=${t}%20${u}`, 'fab fa-whatsapp', 'WhatsApp')}
    <a class="blog-share-btn" href="mailto:?subject=${t}&body=${u}"><i class="fas fa-envelope"></i> Email</a>
    <button type="button" class="blog-share-btn" data-share="copy" data-url="${attr(url)}"><i class="fas fa-link"></i> Copy link</button>
  </div>`;
};

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-share]');
  if (button) {
    const url = button.dataset.url || location.href;
    if (button.dataset.share === 'native') {
      try { await navigator.share({ title: button.dataset.title || document.title, url }); } catch (_) { /* dismissed */ }
      trackEvent('blog_share', { channel: 'native' });
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      button.innerHTML = '<i class="fas fa-check"></i> Copied!';
      setTimeout(() => { button.innerHTML = '<i class="fas fa-link"></i> Copy link'; }, 2000);
    } catch (_) {
      window.prompt('Copy this link:', url);
    }
    trackEvent('blog_share', { channel: 'copy' });
    return;
  }
  const link = event.target.closest('.blog-share a.blog-share-btn');
  if (link) trackEvent('blog_share', { channel: link.textContent.trim().toLowerCase() });
});

// ===== Conversion and Content-Link Analytics =====
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link) return;

  const href = link.getAttribute('href') || '';
  const heading = link.querySelector('h3, h4') || link.closest('.project-card, .paper-item')?.querySelector('h3, h4, .paper-title');
  const labelText = heading ? heading.textContent : link.textContent;
  const label = labelText.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

  if (/Pritam_Deka_CV\.pdf/i.test(href)) {
    trackEvent('cv_download', { source: link.closest('.appmenu') ? 'mobile_menu' : 'page' });
    return;
  }

  if (link.matches('.paper-link')) {
    trackEvent('content_link_open', { content_type: 'publication', label });
    return;
  }

  if (link.matches('.project-link, .project-card, .featured-card')) {
    trackEvent('content_link_open', { content_type: 'project', label });
    return;
  }

  if (link.matches('.landing-btn, .hero-btn, .cta-button, .cv-download-btn') || href.startsWith('mailto:')) {
    trackEvent('primary_cta', {
      action: href.startsWith('mailto:') ? 'email' : label,
      destination: href.startsWith('http') ? 'external' : 'internal',
    });
  }
});

// ===== Publications-per-year chart (papers page) =====
(function renderPubChart() {
  const host = document.getElementById('pub-chart');
  if (!host) return;
  const counts = {};
  document.querySelectorAll('.paper-item[data-year]').forEach(li => {
    const y = li.dataset.year;
    counts[y] = (counts[y] || 0) + 1;
  });
  const years = Object.keys(counts).sort();
  if (!years.length) return;
  const max = Math.max(...Object.values(counts));
  host.innerHTML = years.map(y => {
    const pct = Math.round((counts[y] / max) * 100);
    return `<button type="button" class="pub-bar" data-year="${y}" aria-label="${counts[y]} publication${counts[y] > 1 ? 's' : ''} in ${y}">
      <span class="pub-bar-count">${counts[y]}</span>
      <span class="pub-bar-fill" style="--h:${pct}%"></span>
      <span class="pub-bar-year">${y === 'older' ? 'Older' : y}</span>
    </button>`;
  }).join('');
  host.hidden = false;
  host.addEventListener('click', (e) => {
    const bar = e.target.closest('.pub-bar');
    if (!bar) return;
    const y = bar.dataset.year;
    const key = (y === 'older' || Number(y) < 2022) ? 'older' : y;
    const btn = document.querySelector(`.filter-btn[data-filter="${key}"]`);
    if (btn) btn.click();
  });
})();

// ===== Count-up for static header stats =====
(function countUpStatic() {
  document.querySelectorAll('.page-header-stats .ph-num').forEach(el => {
    if (el.id) return; // dynamic ones are handled by their own fetch code
    const target = parseInt(el.textContent, 10);
    if (!Number.isFinite(target)) return;
    el.textContent = '0';
    whenVisible(el, () => animateCounter(el, target, 900));
  });
})();

// ===== Animated projects showcase =====
(function setupShowcase() {
  const root = document.getElementById('showcase');
  if (!root) return;
  const tabs = [...root.querySelectorAll('.showcase-tab')];
  const slides = [...root.querySelectorAll('.showcase-slide')];
  const urlEl = document.getElementById('showcase-url');
  let current = 0;
  function show(i) {
    current = (i + tabs.length) % tabs.length;
    tabs.forEach((t, n) => {
      const on = n === current;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    slides.forEach((s, n) => s.classList.toggle('active', n === current));
    if (urlEl) urlEl.textContent = slides[current].dataset.url;
    const img = slides[current].querySelector('img');
    if (img) img.loading = 'eager';
  }
  tabs.forEach((t, n) => t.addEventListener('click', () => show(n)));
  // Progress bar animation ends -> advance (pausing the animation pauses autoplay)
  root.addEventListener('animationend', (e) => {
    if (e.animationName === 'sd-progress') show(current + 1);
  });
  const pause = () => root.classList.add('paused');
  const resume = () => root.classList.remove('paused');
  root.addEventListener('mouseenter', pause);
  root.addEventListener('mouseleave', resume);
  root.addEventListener('focusin', pause);
  root.addEventListener('focusout', resume);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => en.isIntersecting ? resume() : pause(), { threshold: 0.3 }).observe(root);
    pause();
  }
})();

// ===== Career highlights timeline (data-driven; add a line to grow it) =====
(function renderCareerTimeline() {
  const host = document.querySelector('.career-timeline');
  if (!host) return;
  // ym = YYYY-MM (ordering); noMonth hides the month when it is unknown
  const TYPES = {
    venture:   { icon: 'fa-rocket',         label: 'Venture' },
    career:    { icon: 'fa-briefcase',      label: 'Role' },
    award:     { icon: 'fa-trophy',         label: 'Award' },
    education: { icon: 'fa-graduation-cap', label: 'Education' },
    talk:      { icon: 'fa-microphone',     label: 'Talk' },
    teaching:  { icon: 'fa-chalkboard-teacher', label: 'Teaching' },
    review:    { icon: 'fa-clipboard-check', label: 'Review' },
    service:   { icon: 'fa-handshake',      label: 'Service' }
  };
  const MILESTONES = [
    { ym: '2026-12', type: 'award',     title: 'NESFIC 2026 D\u201123 winner', text: 'Khyontek AI selected as a winner of the pregnancy-induced hypertension challenge (Government of Assam).' },
    { ym: '2026-11', type: 'service',   title: 'AI Engineer, AICC', text: 'AI Collaboration Centre, Queen\u2019s University Belfast: SME scoping, consultancy and hands-on delivery.' },
    { ym: '2026-09', type: 'venture',   title: 'Launched Spasht Health', text: 'Free medical report reader for India, in English and 19 Indian languages.' },
    { ym: '2026-06', type: 'review',    title: 'Reviewer, ICML & NeurIPS', text: 'Peer review for two major ML conferences.', noMonth: true },
    { ym: '2026-01', type: 'venture',   title: 'Co-founded Khyontek AI', text: 'AI Product Lead building SME-focused AI products in Guwahati.' },
    { ym: '2025-05', type: 'teaching',  title: 'Taught OOP with C++', text: 'Subject teacher at INTO Queen\u2019s University Belfast.' },
    { ym: '2025-01', type: 'talk',      title: 'Vision & Language Symposium', text: 'Main speaker at Queen\u2019s University Belfast.' },
    { ym: '2024-12', type: 'education', title: 'PhD completed, QUB', text: 'Evidence-based verification of online health information.' },
    { ym: '2024-05', type: 'career',    title: 'Research Fellow, PwC ARC', text: 'Agentic and multimodal AI for document and process understanding.' },
    { ym: '2023-07', type: 'career',    title: 'Senior Research Assistant', text: 'AI and cyber security at the University of Southampton.' },
    { ym: '2021-11', type: 'award',     title: 'Best Paper, iiWAS', text: 'Best paper award for health fact-checking research.', noMonth: true },
    { ym: '2019-10', type: 'education', title: 'Began PhD at QUB', text: 'Computer Science, Queen\u2019s University Belfast.' }
  ];
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const items = MILESTONES.slice().sort((a, b) => a.ym.localeCompare(b.ym)); // oldest -> newest
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const VISIBLE_MOBILE = 6; // phones show the latest N, the rest behind a button
  let lastYear = '', n = 0;
  let list = '';
  items.forEach((m, idx) => {
    const [y, mo] = m.ym.split('-');
    const fromEnd = items.length - 1 - idx;
    const extra = fromEnd >= VISIBLE_MOBILE ? ' ct3-extra' : '';
    if (y !== lastYear) {
      const yearVisible = items.some((q, qi) => q.ym.startsWith(y) && items.length - 1 - qi < VISIBLE_MOBILE);
      list += `<li class="ct3-year${yearVisible ? '' : ' ct3-extra'}" aria-hidden="true"><span>${y}</span></li>`;
      lastYear = y;
    }
    const t = TYPES[m.type] || TYPES.career;
    const when = m.noMonth ? y : `${MONTHS[+mo - 1]} ${y}`;
    list += `<li class="ct3-item${extra}${fromEnd === 0 ? ' ct3-latest' : ''}" data-type="${m.type}" style="--i:${n++}">
      <time class="ct3-when" datetime="${m.ym}">${when}</time>
      <span class="ct3-dot" aria-hidden="true"><i class="fas ${t.icon}"></i></span>
      <article class="ct3-card"><span class="ct3-chip">${t.label}</span><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></article></li>`;
  });
  host.classList.add('ct3');
  host.innerHTML = `
    <div class="ct3-viewport">
      <button type="button" class="ct3-nav ct3-prev" aria-label="Earlier milestones"><i class="fas fa-chevron-left"></i></button>
      <div class="ct3-track" tabindex="0" role="region" aria-label="Career timeline. Scroll sideways or use the arrow keys.">
        <ol class="ct3-list">${list}</ol>
      </div>
      <button type="button" class="ct3-nav ct3-next" aria-label="Later milestones"><i class="fas fa-chevron-right"></i></button>
    </div>
    <div class="ct3-progress" aria-hidden="true"><span></span></div>
    <button type="button" class="ct3-more" aria-expanded="false">Show earlier milestones <i class="fas fa-chevron-down"></i></button>`;

  const track = host.querySelector('.ct3-track');
  const bar = host.querySelector('.ct3-progress span');
  const prev = host.querySelector('.ct3-prev');
  const next = host.querySelector('.ct3-next');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = () => Math.max(240, track.clientWidth * 0.7);

  let raf = 0;
  const sync = () => {
    raf = 0;
    const max = track.scrollWidth - track.clientWidth;
    const p = max > 0 ? track.scrollLeft / max : 1;
    bar.style.transform = `scaleX(${p})`;
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = track.scrollLeft >= max - 4;
  };
  track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
  });
  // Convert vertical wheel to sideways scroll while the pointer is over the track (desktop only)
  track.addEventListener('wheel', (e) => {
    if (window.innerWidth <= 700 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = track.scrollWidth - track.clientWidth;
    const atEdge = (e.deltaY < 0 && track.scrollLeft <= 0) || (e.deltaY > 0 && track.scrollLeft >= max - 1);
    if (atEdge) return; // let the page scroll on
    e.preventDefault();
    track.scrollLeft += e.deltaY;
  }, { passive: false });

  const more = host.querySelector('.ct3-more');
  more.addEventListener('click', () => {
    const open = host.classList.toggle('ct3-expanded');
    more.setAttribute('aria-expanded', open ? 'true' : 'false');
    more.firstChild.textContent = open ? 'Show fewer ' : 'Show earlier milestones ';
    more.querySelector('i').className = open ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
  });

  // Start at the newest milestone; when scrolled into view, "play" the career from the start once.
  const toEnd = () => { track.scrollLeft = track.scrollWidth; sync(); };
  toEnd();
  let played = false;
  const play = () => {
    if (played) return; played = true;
    host.classList.add('ct3-in');
    if (reduce || window.innerWidth <= 700) { toEnd(); return; }
    const max = track.scrollWidth - track.clientWidth;
    if (max <= 0) return;
    let cancelled = false;
    const stop = () => { cancelled = true; };
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(ev => track.addEventListener(ev, stop, { once: true, passive: true }));
    const dur = Math.min(4200, 1400 + items.length * 260);
    const t0 = performance.now();
    track.style.scrollSnapType = 'none';
    track.scrollLeft = 0;
    (function frame(now) {
      if (cancelled) { track.style.scrollSnapType = ''; return; }
      const p = Math.min((now - t0) / dur, 1);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      track.scrollLeft = max * e;
      if (p < 1) requestAnimationFrame(frame); else track.style.scrollSnapType = '';
    })(t0);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.35 });
    io.observe(host);
  } else { play(); }
  window.addEventListener('resize', sync, { passive: true });
})();

/* Hero launch reel: autoplays muted when visible, pauses off-screen, sound on request */
(function(){
  const v=document.getElementById('hero-reel'); if(!v) return;
  const snd=document.getElementById('reel-sound'), pp=document.getElementById('reel-play');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let userPaused=reduce;
  const setPP=()=>{pp.innerHTML=v.paused?'<i class="fas fa-play"></i>':'<i class="fas fa-pause"></i>';};
  const setSnd=()=>{const on=!v.muted;snd.setAttribute('aria-pressed',on);snd.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');snd.innerHTML=on?'<i class="fas fa-volume-high"></i> <span>Sound on</span>':'<i class="fas fa-volume-xmark"></i> <span>Sound off</span>';};
  v.volume=0.9; setSnd(); setPP();
  snd.addEventListener('click',()=>{v.muted=!v.muted;setSnd();if(!v.muted&&v.paused){userPaused=false;v.play().catch(()=>{});}});
  pp.addEventListener('click',()=>{if(v.paused){userPaused=false;v.play().catch(()=>{});}else{userPaused=true;v.pause();}});
  v.addEventListener('play',setPP); v.addEventListener('pause',setPP);
  if('IntersectionObserver' in window){
    new IntersectionObserver(es=>es.forEach(e=>{
      if(e.isIntersecting){ if(!userPaused) v.play().catch(()=>{}); } else if(!v.paused){ v.pause(); }
    }),{threshold:.35}).observe(v);
  } else if(!reduce){ v.play().catch(()=>{}); }
})();
