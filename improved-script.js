/**
 * Main Site JavaScript
 * Improved version with better organization, performance, and maintainability
 */

(function($) {
    'use strict';
    
    // Configuration object for centralized settings
    const CONFIG = {
        SCROLL_AMOUNT: 370,
        SCROLL_MULTIPLIER: 3,
        CAROUSEL_SETTINGS: {
            default: {
                items: 4,
                responsive: {
                    0: { items: 1, autoWidth: true, stagePadding: 100 },
                    580: { items: 2 },
                    768: { items: 2 },
                    1000: { items: 4 }
                }
            },
            timing: {
                items: 5,
                responsive: {
                    0: { items: 3 },
                    768: { items: 5 }
                }
            },
            reviews: {
                items: 3,
                margin: 20,
                autoWidth: true,
                responsive: {
                    0: { item: 1, stagePadding: 100 },
                    1000: { items: 4, stagePadding: 120 }
                }
            }
        }
    };

    // Utility functions
    const Utils = {
        debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        },

        throttle(func, limit) {
            let inThrottle;
            return function() {
                const args = arguments;
                const context = this;
                if (!inThrottle) {
                    func.apply(context, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            };
        }
    };

    // Video Management Module
    const VideoManager = {
        init() {
            this.bindEvents();
        },

        bindEvents() {
            $('.close-video').on('click', this.stopVideo);
            $('.slider-video-con').on('click', this.playVideo);
            this.bindVideoStopOnPlay();
        },

        stopVideo() {
            const iframe = $('.video-modal iframe')[0];
            if (iframe && iframe.contentWindow) {
                iframe.contentWindow.postMessage(
                    '{"event":"command","func":"stopVideo","args":""}', 
                    '*'
                );
            }
        },

        playVideo() {
            const $container = $(this);
            const $iframe = $container.parent().find('iframe');
            const currentSrc = $iframe.attr('src');
            
            if (currentSrc && !currentSrc.includes('autoplay=1')) {
                $iframe.attr('src', currentSrc + '?autoplay=1');
            }
            $container.toggleClass('hidden');
        },

        bindVideoStopOnPlay() {
            $('audio, video').on('play', function() {
                const activatedMedia = this;
                $('audio, video').each(function() {
                    if (this !== activatedMedia) {
                        this.pause();
                    }
                });
            });

            // For Flash/Video.js
            $('.video-js').on('click', function() {
                const activatedVideo = this;
                $('.video-js').each(function() {
                    if (this !== activatedVideo && typeof _V_ !== 'undefined') {
                        _V_($(this).attr('id')).pause();
                    }
                });
            });
        }
    };

    // Slider Management Module
    const SliderManager = {
        init() {
            this.initHorizontalScrolling();
            this.initCarousels();
            this.bindNavigationEvents();
        },

        initHorizontalScrolling() {
            // Initialize draggable scrolling for sliders
            const sliders = $('.hotel-slider, .tour-also-grid, .home-tour-grid');
            sliders.each((index, slider) => {
                this.makeDraggable(slider);
            });
        },

        makeDraggable(slider) {
            let isDown = false;
            let startX;
            let scrollLeft;

            const $slider = $(slider);

            $slider.on('mousedown', (e) => {
                isDown = true;
                $slider.addClass('active');
                startX = e.pageX - slider.offsetLeft;
                scrollLeft = slider.scrollLeft;
            });

            $slider.on('mouseleave mouseup', () => {
                isDown = false;
                $slider.removeClass('active');
            });

            $slider.on('mousemove', Utils.throttle((e) => {
                if (!isDown) return;
                e.preventDefault();
                const x = e.pageX - slider.offsetLeft;
                const walk = (x - startX) * CONFIG.SCROLL_MULTIPLIER;
                slider.scrollLeft = scrollLeft - walk;
            }, 16)); // ~60fps
        },

        initCarousels() {
            this.initTabSliders();
            this.initTimingSlider();
            this.initAddressSlider();
            this.initReviewsSlider();
        },

        initTabSliders() {
            let tabIndex = 1;
            $('.tab-slider').each(function() {
                const $slider = $(this);
                const owl = $slider.owlCarousel(CONFIG.CAROUSEL_SETTINGS.default);
                
                const $arrows = $(`.tab-arrows[data-tab="${tabIndex}"]`);
                $arrows.find('.tab-arrow-left').on('click', () => owl.trigger('prev.owl.carousel'));
                $arrows.find('.tab-arrow-right').on('click', () => owl.trigger('next.owl.carousel'));
                
                tabIndex++;
            });
        },

        initTimingSlider() {
            const timing = $('.timign-infopraph-days-slider').owlCarousel(CONFIG.CAROUSEL_SETTINGS.timing);
            
            $('.timing-arrow-left').on('click', () => {
                timing.trigger('prev.owl.carousel');
                this.updateTimingTab(-1);
            });
            
            $('.timing-arrow-right').on('click', () => {
                timing.trigger('next.owl.carousel');
                this.updateTimingTab(1);
            });
        },

        updateTimingTab(direction) {
            const count = $('.timig-infograph-days-item').length;
            const currentTab = $('.days-tab-item.active').data('tab-day') || 1;
            const newTab = currentTab + direction;
            
            if (newTab >= 1 && newTab <= count) {
                $('.timig-infograph-days-item, .days-tab-item').removeClass('active');
                $(`.timig-infograph-days-item[data-tab-day="${newTab}"]`).addClass('active');
                $(`.days-tab-item[data-tab-day="${newTab}"]`).addClass('active');
            }
        },

        initAddressSlider() {
            const address = $('.address-slider').owlCarousel({ items: 1 });
            
            $('.address-slider-left').on('click', () => address.trigger('prev.owl.carousel'));
            $('.address-slider-right').on('click', () => address.trigger('next.owl.carousel'));
            
            $('.address-slider-all').text($('.address-slider .owl-item').length);
            
            address.on('changed.owl.carousel', function(event) {
                const currentItem = event.item.index + 1;
                window.location.hash = currentItem;
                $('.address-slider-current').text(currentItem);
            });
        },

        initReviewsSlider() {
            const reviews = $('.reviews-slider').owlCarousel(CONFIG.CAROUSEL_SETTINGS.reviews);
            
            reviews.on('translated.owl.carousel', () => {
                ReviewManager.checkClasses();
            });
            
            $('.reviews-arrow-left1').on('click', () => reviews.trigger('prev.owl.carousel'));
            $('.reviews-arrow-right2').on('click', () => reviews.trigger('next.owl.carousel'));
        },

        bindNavigationEvents() {
            // Slider arrow navigation
            $('.slider-arrow-left, .slider-arrow-right').on('click', function() {
                const scroll = $(this).data('scroll');
                const gridId = $(this).data('grid');
                const $grid = $('#home-tour-grid-' + gridId).parent('.home-tours-right-col');
                $grid.scrollLeft($grid.scrollLeft() + scroll);
            });

            $('.tour-also-ar1, .tour-also-ar2').on('click', function() {
                const scroll = $(this).data('scroll');
                const $grid = $('.tour-also-grid');
                $grid.scrollLeft($grid.scrollLeft() + scroll);
            });

            $('.tour-also-ar3').on('click', function() {
                const scroll = $(this).data('scroll');
                const $grid = $('.screens');
                $grid.scrollLeft($grid.scrollLeft() + scroll);
            });

            // Hotel slider arrows
            $('.hotel-slider-arrow').on('click', function() {
                const $slider = $('.hotel-slider')[0];
                const scrollAmount = $(this).hasClass('arrow-left') ? -CONFIG.SCROLL_AMOUNT : CONFIG.SCROLL_AMOUNT;
                $slider.scrollLeft = $slider.scrollLeft + scrollAmount;
            });
        }
    };

    // UI Interaction Manager
    const UIManager = {
        init() {
            this.bindToggleEvents();
            this.bindTabEvents();
            this.bindFormEvents();
            this.bindModalEvents();
        },

        bindToggleEvents() {
            // Mobile header toggle
            $('.header-icon').on('click', () => {
                $('.mobile-header, .mobile-menu-header-new').toggleClass('active');
            });

            // Navigation toggler
            $('.nav-toggler-mobile').on('click', function() {
                $(this).find('img').toggleClass('active');
                $('nav').toggleClass('open');
            });

            // Mobile filter
            $('.mobile-tours-opener').on('click', () => $('.mobile-filter').addClass('active'));
            $('.mobile-filter-closer').on('click', () => $('.mobile-filter').removeClass('active'));

            // Reservation buttons
            $('.reservation-bttn-consult, .reservation-bttn-reserv').on('click', function() {
                $('.reservation-bttn-consult, .reservation-bttn-reserv').removeClass('active');
                $(this).addClass('active');
            });

            // Heart buttons
            $('.home-grid-item-heart').on('click', function() {
                $(this).addClass('active');
            });
        },

        bindTabEvents() {
            // Tab changer with screenshot toggle
            let screenshotVisible = false;
            $('.tab-changer').on('click', function() {
                const $container = $(this).parents('.container-fluid');
                const elements = ['.tab-arrows', '.tab-slider-container', '.tab-button', '.reviews-tab'];
                
                elements.forEach(selector => {
                    $container.find(selector).toggleClass('active');
                });
                
                $(this).toggleClass('active');
                
                // Screenshot toggle
                const $screenshots = $("#scrinshotes");
                screenshotVisible = !screenshotVisible;
                $screenshots.css("display", screenshotVisible ? "flex" : "none");
            });

            // Tour tab headers
            $('.tour-tab-header-item').on('click', function() {
                $('.tour-tab-header-item, .tour-tab-grid').removeClass('active');
                const tab = $(this).data('tour-tab');
                $(this).addClass('active');
                $(`.tour-tab-grid[data-tour-tab="${tab}"]`).addClass('active');
            });

            // Timing tabs
            $('.timig-infograph-days-item').on('click', function() {
                const tab = $(this).data('tab-day');
                $('.timig-infograph-days-item, .days-tab-item').removeClass('active');
                $(this).addClass('active');
                $(`.days-tab-item[data-tab-day="${tab}"]`).addClass('active');
            });
        },

        bindFormEvents() {
            // Initialize select styling
            $('.header-search-item select').selectric();

            // Form submission handlers
            $('#call-form-button').on('click', () => {
                if (typeof openCallForm === 'function') {
                    openCallForm();
                }
            });
        },

        bindModalEvents() {
            // Modal event handlers using event delegation
            $('body')
                .on('click', '.wpwp-openCallForm', function() {
                    $('.form-pop-container').toggleClass('active');
                    $('body').toggleClass('invisible');
                })
                .on('click', '.success-popua-btn', function() {
                    $('.popup-success').removeClass('active');
                    $('body').removeClass('invisible');
                })
                .on('click', '.wpwp-closeModal', function() {
                    $('.modal').removeClass('active');
                    $('body').removeClass('invisible');
                })
                .on('click', '.wpwp-openModal', function() {
                    $('.modal').addClass('active');
                })
                .on('click', '.wpwp-closeHamburgerAndOpenModal', function() {
                    ModalManager.closeHamburgerAndOpenModal();
                })
                .on('click', '.wpwp-closeHamburger', function() {
                    ModalManager.closeHamburger();
                })
                .on('click', '.wpwp-openVideoForm', function() {
                    ModalManager.openVideoForm();
                })
                .on('click', '.wpwp-checkInputs', function() {
                    FormManager.checkInputs();
                })
                .on('click', '.wpwp-checkClasses', function() {
                    ReviewManager.checkClasses();
                });

            // Background click and ESC key handlers
            this.initModalClosing();
        },

        initModalClosing() {
            const popupBg = document.querySelector('.modal');
            
            if (popupBg) {
                document.addEventListener('click', (e) => {
                    if (e.target === popupBg) {
                        popupBg.classList.remove('active');
                        $('body').removeClass('invisible');
                    }
                });
            }

            $('body').on('keydown', function(e) {
                if (e.keyCode === 27) { // ESC key
                    $('.modal').removeClass('active');
                    $('body').removeClass('invisible');
                }
            });
        }
    };

    // FAQ Manager
    const FAQManager = {
        init() {
            this.bindEvents();
        },

        bindEvents() {
            $('.faq-header').on('click', function() {
                const $item = $(this).parent('.faq-item, .review-item');
                const isActive = $item.hasClass('active');
                
                // Close all items
                $('.faq-item, .review-item').removeClass('active');
                
                // Toggle current item
                if (!isActive) {
                    $item.addClass('active');
                }
            });
        }
    };

    // Modal Manager
    const ModalManager = {
        closeHamburger() {
            $('.mobile-header, .mobile-menu-header-new').removeClass('active');
        },

        openModal() {
            $('.modal').addClass('active');
        },

        closeHamburgerAndOpenModal() {
            this.closeHamburger();
            this.openModal();
        },

        openVideoForm() {
            $('.video-modal').addClass('active');
        }
    };

    // Form Manager
    const FormManager = {
        checkInputs() {
            let allFilled = true;
            $('.reservation input').each(function() {
                if (!$(this).val().trim()) {
                    allFilled = false;
                    return false; // Break out of loop
                }
            });

            $('.pleaseFill').addClass('hidden');
            if (typeof openThanksForm === 'function') {
                openThanksForm();
            }
        },

        init() {
            // Contact Form 7 success handler
            document.addEventListener('wpcf7mailsent', function(e) {
                $('.form-pop-container').removeClass('active');
                $('.popup-success').addClass('active');
            }, false);
        }
    };

    // Review Manager
    const ReviewManager = {
        checkClasses() {
            const $activeItems = $('.reviews-container .owl-stage .owl-item.active');
            const total = $activeItems.length;

            $('.reviews-container .owl-stage .owl-item').removeClass('firstActiveItem lastActiveItem');

            $activeItems.each(function(index) {
                const $item = $(this);
                if (index === 0) {
                    $item.addClass('firstActiveItem');
                }
                if (index === total - 1 && total > 1) {
                    $item.addClass('lastActiveItem');
                }
            });
        }
    };

    // Legacy function for backward compatibility
    function func1() {
        $('.dateInputs').toggleClass('active');
    }

    // Initialize everything when DOM is ready
    $(document).ready(function() {
        VideoManager.init();
        SliderManager.init();
        UIManager.init();
        FAQManager.init();
        FormManager.init();
        
        // Make func1 globally accessible if needed
        window.func1 = func1;
    });

})(jQuery);