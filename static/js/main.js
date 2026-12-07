/**
 * Veronica Website - Main JavaScript
 * Handles responsive navigation, dynamic link validation modal,
 * gallery image lightbox modal, and search keyword highlighting with auto-scroll.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navMenu = document.getElementById('nav-menu');

    if (mobileMenuBtn && navMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = mobileMenuBtn.querySelector('i');
            if (icon) {
                if (navMenu.classList.contains('active')) {
                    icon.className = 'fa fa-times';
                } else {
                    icon.className = 'fa fa-bars';
                }
            }
        });
    }

    // 2. Dynamic Page Notice Modal (for non-existent links)
    function setupNoticeModal() {
        if (document.getElementById('page-notice-modal-overlay')) {
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'page-notice-modal-overlay';
        overlay.className = 'modal-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-hidden', 'true');

        overlay.innerHTML = `
            <div class="notice-modal-box" id="notice-modal-box">
                <button type="button" class="modal-close-btn" id="modal-close-btn" aria-label="Close modal">
                    <i class="fa fa-times"></i>
                </button>
                <div class="modal-body-content">
                    <div class="modal-icon-badge">
                        <i class="fa fa-compass"></i>
                    </div>
                    <h3 class="modal-heading">Under Construction</h3>
                    <p class="modal-message">
                        Sorry, the <span class="modal-highlight-page" id="modal-page-name"></span> page doesn't exist yet.
                    </p>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const closeBtn = overlay.querySelector('#modal-close-btn');
        const modalBox = overlay.querySelector('#notice-modal-box');

        // Only the X button can close the modal
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeNoticeModal();
        });

        // Clicking on the modal box itself will NOT close it
        modalBox.addEventListener('click', (e) => {
            e.stopPropagation();
        });

        // Clicking on the background overlay will NOT close it (explicitly required)
        overlay.addEventListener('click', (e) => {
            // Do nothing when clicking backdrop
        });
    }

    setupNoticeModal();

    const noticeModalOverlay = document.getElementById('page-notice-modal-overlay');
    const noticeModalPageName = document.getElementById('modal-page-name');

    function openNoticeModal(pageName) {
        if (!noticeModalOverlay) return;
        if (noticeModalPageName) {
            noticeModalPageName.textContent = pageName || 'requested';
        }
        noticeModalOverlay.classList.add('active');
        noticeModalOverlay.setAttribute('aria-hidden', 'false');
    }
    window.openNoticeModal = openNoticeModal;

    function closeNoticeModal() {
        if (!noticeModalOverlay) return;
        noticeModalOverlay.classList.remove('active');
        noticeModalOverlay.setAttribute('aria-hidden', 'true');
    }

    // 3. Dynamic Navbar Links Validation
    const navLinks = document.querySelectorAll('.nav-menu .nav-link');

    navLinks.forEach((link) => {
        link.addEventListener('click', async (e) => {
            const rawHref = link.getAttribute('href');
            const pageName = link.textContent.trim();

            // Case A: Missing href or in-page anchor
            if (!rawHref || rawHref === '#') {
                e.preventDefault();
                openNoticeModal(pageName);
                return;
            }

            if (rawHref.startsWith('#')) {
                // If it's an anchor (e.g. #donate, #mass-times), check if element exists on current page
                const targetEl = document.querySelector(rawHref);
                if (!targetEl) {
                    e.preventDefault();
                    openNoticeModal(pageName);
                    return;
                }
                return;
            }

            // Case B: External link or special protocols
            if (
                rawHref.startsWith('mailto:') ||
                rawHref.startsWith('tel:') ||
                rawHref.startsWith('javascript:') ||
                rawHref.startsWith('http://') ||
                rawHref.startsWith('https://') ||
                rawHref.startsWith('//')
            ) {
                return;
            }

            // Case C: Relative / internal page route (e.g. /home, /contact, /beliefs, /gallery, /donate, etc.)
            const currentPath = window.location.pathname;
            if (rawHref === currentPath || (currentPath === '/' && rawHref === '/home')) {
                return;
            }

            // Check if route exists on server dynamically
            e.preventDefault();
            try {
                const response = await fetch(rawHref, { method: 'HEAD' });
                if (response.ok) {
                    window.location.href = rawHref;
                } else {
                    openNoticeModal(pageName);
                }
            } catch (err) {
                openNoticeModal(pageName);
            }
        });
    });

    // 4. Gallery Image Lightbox Modal
    function setupGalleryLightbox() {
        const galleryCards = document.querySelectorAll('.gallery-card');
        if (!galleryCards || galleryCards.length === 0) return;

        let lightboxOverlay = document.getElementById('gallery-lightbox-overlay');
        if (!lightboxOverlay) {
            lightboxOverlay = document.createElement('div');
            lightboxOverlay.id = 'gallery-lightbox-overlay';
            lightboxOverlay.className = 'gallery-lightbox-overlay';
            lightboxOverlay.setAttribute('role', 'dialog');
            lightboxOverlay.setAttribute('aria-modal', 'true');
            lightboxOverlay.setAttribute('aria-hidden', 'true');

            lightboxOverlay.innerHTML = `
                <div class="gallery-lightbox-box" id="gallery-lightbox-box">
                    <button type="button" class="gallery-close-btn" id="gallery-close-btn" aria-label="Close image lightbox">
                        <i class="fa fa-times"></i>
                    </button>
                    <div class="gallery-lightbox-img-wrapper">
                        <img src="" alt="" id="gallery-lightbox-img" class="gallery-lightbox-img">
                    </div>
                    <div class="gallery-lightbox-caption" id="gallery-lightbox-caption"></div>
                </div>
            `;

            document.body.appendChild(lightboxOverlay);

            const closeBtn = lightboxOverlay.querySelector('#gallery-close-btn');
            const modalBox = lightboxOverlay.querySelector('#gallery-lightbox-box');

            // Only X button closes the modal
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeLightbox();
            });

            // Clicking inside the modal does NOT close it
            modalBox.addEventListener('click', (e) => {
                e.stopPropagation();
            });

            // Clicking outside on the overlay does NOT close it (as explicitly requested)
            lightboxOverlay.addEventListener('click', (e) => {
                // Do nothing
            });
        }

        const lightboxImg = lightboxOverlay.querySelector('#gallery-lightbox-img');
        const lightboxCaption = lightboxOverlay.querySelector('#gallery-lightbox-caption');

        function openLightbox(imgSrc, captionText) {
            if (!lightboxOverlay || !lightboxImg) return;
            lightboxImg.src = imgSrc;
            lightboxImg.alt = captionText;
            if (lightboxCaption) {
                lightboxCaption.textContent = captionText;
            }
            lightboxOverlay.classList.add('active');
            lightboxOverlay.setAttribute('aria-hidden', 'false');
        }

        function closeLightbox() {
            if (!lightboxOverlay) return;
            lightboxOverlay.classList.remove('active');
            lightboxOverlay.setAttribute('aria-hidden', 'true');
        }

        galleryCards.forEach((card) => {
            card.addEventListener('click', () => {
                const img = card.querySelector('.gallery-img');
                const caption = card.querySelector('.gallery-caption');
                if (img) {
                    const src = img.getAttribute('src');
                    const captionText = caption ? caption.textContent.trim() : (img.getAttribute('alt') || 'Gallery Image');
                    openLightbox(src, captionText);
                }
            });
        });
    }

    setupGalleryLightbox();

    // 5. Keyword Highlighting and Smooth Scrolling on Destination Pages
    function setupSearchHighlightAndScroll() {
        const urlParams = new URLSearchParams(window.location.search);
        const query = urlParams.get('q') || urlParams.get('highlight');
        if (!query || !query.trim()) return;

        // Skip on search results page itself
        if (window.location.pathname.includes('/search')) return;

        const searchTerm = query.trim();
        const contentArea = document.querySelector('.content-container') || document.querySelector('main');
        if (!contentArea) return;

        const escapedTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(${escapedTerm})`, 'gi');
        let firstMatch = null;

        function walkTextNodes(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.nodeValue;
                if (regex.test(text)) {
                    const span = document.createElement('span');
                    span.innerHTML = text.replace(regex, '<mark class="page-search-highlight glowing">$1</mark>');
                    node.parentNode.replaceChild(span, node);
                    if (!firstMatch) {
                        firstMatch = span.querySelector('.page-search-highlight');
                    }
                }
            } else if (
                node.nodeType === Node.ELEMENT_NODE &&
                !['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'BUTTON', 'NAV', 'HEADER', 'FOOTER'].includes(node.tagName.toUpperCase()) &&
                !node.classList.contains('page-search-highlight')
            ) {
                Array.from(node.childNodes).forEach(walkTextNodes);
            }
        }

        walkTextNodes(contentArea);

        if (firstMatch) {
            setTimeout(() => {
                firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 350);

            // Stop the glow animation when the user clicks anywhere on the page
            const stopGlow = () => {
                document.querySelectorAll('.page-search-highlight.glowing').forEach((el) => {
                    el.classList.remove('glowing');
                });
                document.removeEventListener('click', stopGlow);
            };

            setTimeout(() => {
                document.addEventListener('click', stopGlow);
            }, 100);
        }
    }

    setupSearchHighlightAndScroll();

    // 5. Admin Portal Footer Modal & Authentication
    function setupAdminPortalModal() {
        const openBtn = document.getElementById('open-admin-modal-btn');
        if (!openBtn) return;

        let modalOverlay = document.getElementById('admin-portal-modal-overlay');
        if (!modalOverlay) {
            modalOverlay = document.createElement('div');
            modalOverlay.id = 'admin-portal-modal-overlay';
            modalOverlay.className = 'modal-overlay';
            modalOverlay.setAttribute('role', 'dialog');
            modalOverlay.setAttribute('aria-modal', 'true');
            modalOverlay.setAttribute('aria-hidden', 'true');

            modalOverlay.innerHTML = `
                <div class="admin-modal-box" id="admin-modal-box">
                    <button type="button" class="modal-close-btn" id="admin-modal-close-btn" aria-label="Close admin modal">
                        <i class="fa fa-times"></i>
                    </button>
                    <div class="modal-body-content">
                        <div class="modal-icon-badge">
                            <i class="fa fa-shield-alt"></i>
                        </div>
                        <h3 class="modal-heading">Admin Portal</h3>
                        <p class="admin-modal-subtitle">Enter the administrator password to continue.</p>
                        <form id="admin-portal-login-form" class="admin-modal-form" novalidate>
                            <div class="admin-input-wrapper">
                                <input
                                    type="password"
                                    id="admin-portal-password-input"
                                    class="admin-modal-input"
                                    placeholder="Password"
                                    autocomplete="current-password"
                                    aria-label="Admin Portal Password"
                                    required
                                >
                                <button
                                    type="button"
                                    id="admin-password-toggle-btn"
                                    class="admin-password-toggle"
                                    aria-label="Show password"
                                    title="Show password"
                                >
                                    <svg class="eye-icon-open" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                                        <path fill="currentColor" d="M12 5C6.5 5 2 8.7 0.7 12c1.3 3.3 5.8 7 11.3 7s10-3.7 11.3-7C22 8.7 17.5 5 12 5zm0 11.5c-2.5 0-4.5-2-4.5-4.5S9.5 7.5 12 7.5s4.5 2 4.5 4.5-2 4.5-4.5 4.5z"/>
                                        <path fill="currentColor" d="M12 9.2a2.8 2.8 0 1 0 2.8 2.8 1.2 1.2 0 0 1-1.6-1.6A2.8 2.8 0 0 0 12 9.2z"/>
                                    </svg>
                                    <svg class="eye-icon-closed" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" hidden>
                                        <path fill="currentColor" d="M12 5C6.5 5 2 8.7 0.7 12c1.3 3.3 5.8 7 11.3 7s10-3.7 11.3-7C22 8.7 17.5 5 12 5zm0 11.5c-2.5 0-4.5-2-4.5-4.5S9.5 7.5 12 7.5s4.5 2 4.5 4.5-2 4.5-4.5 4.5z"/>
                                        <path fill="currentColor" d="M12 9.2a2.8 2.8 0 1 0 2.8 2.8 1.2 1.2 0 0 1-1.6-1.6A2.8 2.8 0 0 0 12 9.2z"/>
                                        <path stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" d="M3.5 3.5l17 17"/>
                                        <path stroke="currentColor" stroke-width="2.1" stroke-linecap="round" d="M3.5 3.5l17 17"/>
                                    </svg>
                                </button>
                            </div>
                            <p id="admin-portal-error" class="admin-modal-error" hidden></p>
                            <button type="submit" id="admin-portal-submit-btn" class="admin-modal-submit">
                                Enter Portal
                            </button>
                        </form>
                    </div>
                </div>
            `;
            document.body.appendChild(modalOverlay);
        }

        const closeBtn = document.getElementById('admin-modal-close-btn');
        const modalBox = document.getElementById('admin-modal-box');
        const loginForm = document.getElementById('admin-portal-login-form');
        const passwordInput = document.getElementById('admin-portal-password-input');
        const passwordToggleBtn = document.getElementById('admin-password-toggle-btn');
        const eyeIconOpen = passwordToggleBtn ? passwordToggleBtn.querySelector('.eye-icon-open') : null;
        const eyeIconClosed = passwordToggleBtn ? passwordToggleBtn.querySelector('.eye-icon-closed') : null;
        const errorLabel = document.getElementById('admin-portal-error');
        const submitBtn = document.getElementById('admin-portal-submit-btn');

        function setPasswordVisible(visible) {
            if (!passwordInput || !passwordToggleBtn) return;
            passwordInput.type = visible ? 'text' : 'password';
            if (eyeIconOpen) eyeIconOpen.hidden = visible;
            if (eyeIconClosed) eyeIconClosed.hidden = !visible;
            const label = visible ? 'Hide password' : 'Show password';
            passwordToggleBtn.setAttribute('aria-label', label);
            passwordToggleBtn.setAttribute('title', label);
        }

        function openAdminModal() {
            if (errorLabel) {
                errorLabel.textContent = '';
                errorLabel.hidden = true;
            }
            if (passwordInput) {
                passwordInput.value = '';
            }
            setPasswordVisible(false);
            modalOverlay.classList.add('active');
            modalOverlay.setAttribute('aria-hidden', 'false');
            setTimeout(() => passwordInput && passwordInput.focus(), 100);
        }

        if (passwordToggleBtn) {
            passwordToggleBtn.addEventListener('click', () => {
                const isCurrentlyHidden = passwordInput && passwordInput.type === 'password';
                setPasswordVisible(isCurrentlyHidden);
                if (passwordInput) passwordInput.focus();
            });
        }

        function closeAdminModal() {
            modalOverlay.classList.remove('active');
            modalOverlay.setAttribute('aria-hidden', 'true');
        }

        openBtn.addEventListener('click', openAdminModal);
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeAdminModal();
        });
        modalBox.addEventListener('click', (e) => e.stopPropagation());
        modalOverlay.addEventListener('click', closeAdminModal);

        if (passwordInput) {
            passwordInput.addEventListener('input', () => {
                if (errorLabel) {
                    errorLabel.textContent = '';
                    errorLabel.hidden = true;
                }
            });
        }

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const password = passwordInput ? passwordInput.value : '';
                if (!password.trim()) {
                    errorLabel.textContent = 'Please enter a password.';
                    errorLabel.hidden = false;
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.textContent = 'Verifying...';

                try {
                    const response = await fetch('/api/portal_login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ password })
                    });
                    const data = await response.json().catch(() => ({}));

                    if (response.ok && data.status === 'ok' && data.entry_token) {
                        const postForm = document.createElement('form');
                        postForm.method = 'POST';
                        postForm.action = data.redirect || '/admin';
                        postForm.style.display = 'none';

                        const tokenField = document.createElement('input');
                        tokenField.type = 'hidden';
                        tokenField.name = 'entry_token';
                        tokenField.value = data.entry_token;
                        postForm.appendChild(tokenField);

                        document.body.appendChild(postForm);
                        postForm.submit();
                        return;
                    }

                    errorLabel.textContent = data.message || 'Wrong password. Please try again.';
                    errorLabel.hidden = false;
                    if (passwordInput) {
                        passwordInput.select();
                    }
                } catch (err) {
                    errorLabel.textContent = 'Unable to reach server. Please try again.';
                    errorLabel.hidden = false;
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Enter Portal';
                }
            });
        }
    }

    setupAdminPortalModal();
});

