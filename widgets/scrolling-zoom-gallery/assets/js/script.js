(function ($) {
    $(window).on("elementor/frontend/init", function () {

        // Define a custom Elementor frontend handler
        var WPMOZOScrollingZoomGallery = elementorModules.frontend.handlers.Base.extend({

            bindEvents: function () {
                this.change();
            },

            change: function () {
                const $galleryWrapper = this.$element.find('.wpmozo_scrolling_zoom_gallery');

                if ($galleryWrapper.length > 0 && window.anime && window.wpmozoScroll) {

                    // Wait until all images are loaded before initializing animation
                    $galleryWrapper.imagesLoaded(function () {

                        // For each gallery on the page
                        $galleryWrapper.each((index, gallery) => {

                            // Elements inside the gallery
                            let scroller   = gallery.querySelector('.wpmozo_scroll_zoom_gallery_scroller');
                            let innerObj   = gallery.querySelector('.wpmozo_scroll_zoom_gallery_inner');
                            let images     = gallery.querySelectorAll('.wpmozo_scroll_zoom_gallery_item');

                            // Get initial opacity from data attribute
                            let startOpacity = parseFloat(scroller.dataset.start_opacity);
                            let imageCount   = images.length;

                            // Timeline driven by scroll. Each zoom step lasts imageCount * 2
                            // seconds after the last one; image i fades in from second i.
                            let stepMs = imageCount * 2 * 1000;
                            let tl = anime.createTimeline({
                                autoplay: false,
                                defaults: {
                                    duration: stepMs,
                                    ease: 'linear'
                                }
                            });

                            // Animate each image in sequence
                            images.forEach((img, i) => {
                                let translateZ = (i + 1) * 200 + 100;
                                let transZ = -(i + 1) * 200;

                                // Start state shown before scrolling, as GSAP's fromTo did.
                                anime.utils.set(img, { opacity: startOpacity, z: transZ });

                                tl.add(innerObj, {
                                    z: translateZ
                                })
                                .add(
                                    img,
                                    { opacity: [startOpacity, 1], z: [transZ, transZ] },
                                    i * 1000 // position in timeline
                                );
                            });

                            window.wpmozoScroll.create({
                                trigger: scroller,
                                start: "top top",
                                end: `+=${imageCount * 150}%`,
                                scrub: 1,
                                pin: true,
                                animation: tl,

                                onEnter: () => document.documentElement.classList.add('wpmozo_hide_scrollbar'),
                                onLeave: () => document.documentElement.classList.remove('wpmozo_hide_scrollbar'),
                                onEnterBack: () => document.documentElement.classList.add('wpmozo_hide_scrollbar'),
                                onLeaveBack: () => document.documentElement.classList.remove('wpmozo_hide_scrollbar')
                            });
                        });
                    });
                }
            },
        });

        // Attach the handler to Elementor frontend
        elementorFrontend.elementsHandler.attachHandler(
            "wpmozo_ae_scrolling_zoom_gallery",
            WPMOZOScrollingZoomGallery
        );

    });
})(jQuery);
