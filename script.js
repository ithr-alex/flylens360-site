const header = document.getElementById('header');

function syncHeaderScrollState() {
    if (header) {
        header.classList.toggle('scrolled', window.scrollY > 50);
    }
}

syncHeaderScrollState();
window.addEventListener('scroll', syncHeaderScrollState, { passive: true });

const themeBtn = document.getElementById('theme-toggle');
const htmlEl = document.documentElement;
const themeColorMeta = document.getElementById('theme-color-meta');

function readStoredTheme() {
    try {
        return localStorage.getItem('theme');
    } catch (err) {
        return null;
    }
}

function writeStoredTheme(theme) {
    try {
        localStorage.setItem('theme', theme);
        return true;
    } catch (err) {
        return false;
    }
}

function applyTheme(theme) {
    const isLight = theme === 'light';
    if (isLight) {
        htmlEl.removeAttribute('data-theme');
        if (themeBtn) {
            themeBtn.textContent = '◐';
            themeBtn.setAttribute('aria-pressed', 'false');
            themeBtn.setAttribute('aria-label', 'Switch to dark theme');
        }
        if (themeColorMeta) themeColorMeta.setAttribute('content', '#F9F7F4');
    } else {
        htmlEl.setAttribute('data-theme', 'dark');
        if (themeBtn) {
            themeBtn.textContent = '☼';
            themeBtn.setAttribute('aria-pressed', 'true');
            themeBtn.setAttribute('aria-label', 'Switch to light theme');
        }
        if (themeColorMeta) themeColorMeta.setAttribute('content', '#000000');
    }
}

applyTheme(readStoredTheme() === 'light' ? 'light' : 'dark');

if (themeBtn) {
    themeBtn.addEventListener('click', () => {
        const nextTheme = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
        writeStoredTheme(nextTheme);
    });
}

const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');

function closeMobileMenu() {
    if (!navLinks || !menuToggle) return;
    navLinks.classList.remove('active');
    menuToggle.textContent = '☰';
    menuToggle.setAttribute('aria-expanded', 'false');
}

if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('active');
        menuToggle.textContent = isOpen ? '✕' : '☰';
        menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('active')) {
            closeMobileMenu();
            menuToggle.focus();
        }
    });
}

if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const introVideo = document.querySelector('.intro-video');
    if (introVideo && typeof introVideo.pause === 'function') {
        introVideo.pause();
    }
}

/* Keep only the active slide's WebGL tour loaded so off-screen embeds do not exhaust mobile memory */
function syncActiveTourIframe(activeSlide) {
    const activeIframe = activeSlide ? activeSlide.querySelector('iframe') : null;
    document.querySelectorAll('.mySwiper .swiper-slide iframe').forEach(iframe => {
        if (iframe === activeIframe) {
            if (!iframe.getAttribute('src') && iframe.dataset.src) {
                iframe.src = iframe.dataset.src;
            }
        } else if (iframe.hasAttribute('src')) {
            iframe.removeAttribute('src');
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const portfolioSection = document.getElementById('portfolio');
    const swiperWrapper = document.querySelector('.swiper-wrapper');

    if (portfolioSection) {
        if (typeof Swiper === 'function') {
            let portfolioLoaded = false;
            let swiperInitialized = false;

            const swiper = new Swiper('.mySwiper', {
                loop: true,
                observer: true,
                observeParents: true,
                touchStartPreventDefault: false,
                navigation: {
                    nextEl: '.swiper-button-next',
                    prevEl: '.swiper-button-prev',
                },
                pagination: {
                    el: '.swiper-pagination',
                    clickable: true,
                },
                on: {
                    slideChange: function () {
                        document.querySelectorAll('.swiper-slide.interactive').forEach(slide => {
                            slide.classList.remove('interactive');
                        });

                        // Skip init-time slideChange so the first tour still waits for viewport entry
                        if (!swiperInitialized) return;
                        portfolioLoaded = true;
                        syncActiveTourIframe(this.slides[this.activeIndex]);
                    }
                }
            });

            swiperInitialized = true;

            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver((entries, obs) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting && !portfolioLoaded) {
                            portfolioLoaded = true;
                            syncActiveTourIframe(swiper.slides[swiper.activeIndex]);
                            obs.disconnect();
                        }
                    });
                }, { rootMargin: '300px 0px' });

                observer.observe(portfolioSection);
            } else {
                portfolioLoaded = true;
                syncActiveTourIframe(swiper.slides[swiper.activeIndex]);
            }
        } else {
            // Fallback when Swiper CDN fails or is blocked: load the first tour directly
            syncActiveTourIframe(document.querySelector('.mySwiper .swiper-slide'));
        }

        if (swiperWrapper) {
            swiperWrapper.addEventListener('click', (e) => {
                const guard = e.target.closest('.tour-guard');
                if (guard) {
                    const slide = guard.closest('.swiper-slide');
                    if (slide) slide.classList.add('interactive');
                    return;
                }

                const lockBtn = e.target.closest('.tour-lock-btn');
                if (lockBtn) {
                    const slide = lockBtn.closest('.swiper-slide');
                    if (slide) slide.classList.remove('interactive');
                }
            });
        }
    }

    document.querySelectorAll('[data-cookie-settings]').forEach(trigger => {
        trigger.addEventListener('click', () => {
            if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') {
                window.Cookiebot.renew();
                return;
            }
            const cookieStatus = document.querySelector('[data-cookie-status]');
            if (cookieStatus) {
                cookieStatus.style.display = 'block';
                cookieStatus.textContent = 'Cookie settings dialog is unavailable (likely blocked by a browser setting or ad blocker). You can manage cookies in your browser settings.';
                const cookiesSection = document.getElementById('cookies');
                if (cookiesSection && typeof cookiesSection.scrollIntoView === 'function') {
                    cookiesSection.scrollIntoView({ behavior: 'smooth' });
                }
            } else {
                window.location.href = 'privacy.html#cookies';
            }
        });
    });
});

const form = document.getElementById('inquiry-form');
const statusEl = document.getElementById('form-status');
const submitBtn = document.getElementById('submit-btn');

if (form && statusEl && submitBtn) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        statusEl.style.display = 'none';
        statusEl.textContent = '';
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { 'Accept': 'application/json' },
                signal: controller.signal
            });
            if (response.ok) {
                statusEl.style.display = 'block';
                statusEl.style.color = 'var(--accent)';
                statusEl.textContent = 'Thank you. Your inquiry has been sent.';
                form.reset();
            } else {
                let errorMsg = 'Could not send your inquiry. Please try again or email sales@flylens360.com.';
                try {
                    const data = await response.json();
                    if (data && Array.isArray(data.errors) && data.errors.length > 0) {
                        const messages = data.errors.map(err => err.message).filter(Boolean);
                        if (messages.length > 0) {
                            errorMsg = messages.join(' ');
                        }
                    }
                } catch (parseErr) {
                    /* Non-JSON error body; keep fallback message. */
                }
                statusEl.style.display = 'block';
                statusEl.style.color = 'var(--danger)';
                statusEl.textContent = errorMsg;
            }
        } catch (err) {
            statusEl.style.display = 'block';
            statusEl.style.color = 'var(--danger)';
            statusEl.textContent = err && err.name === 'AbortError'
                ? 'Request timed out. Please try again or email sales@flylens360.com.'
                : 'Could not send your inquiry. Please try again or email sales@flylens360.com.';
        } finally {
            clearTimeout(timeoutId);
            submitBtn.textContent = 'Submit Inquiry';
            submitBtn.disabled = false;
        }
    });
}
