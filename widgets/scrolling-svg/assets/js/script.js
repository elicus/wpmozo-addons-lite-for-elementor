jQuery(window).on("elementor/frontend/init", function () {

    var ScrollingSvgHandler = elementorModules.frontend.handlers.Base.extend({

        onInit: function () {
            this.initScrollingSVG();
        },

        initScrollingSVG: function () {

            var $wrapper = this.$element.find('.wpmozo_scrolling_svg_wrapper');
            if (!$wrapper.length) return;

            var $inner = $wrapper.find('.wpmozo_scrolling_svg_inner');
            var $svg = $wrapper.find('.animated-svg');
            if (!$svg.length) return;

            var $elements = $svg.find('path, rect, circle, ellipse, polygon, polyline, line');
            if (!$elements.length || !window.wpmozoScroll) return;

            var wrapper = $wrapper[0];
            var inner = $inner[0];

            var reverseDraw = $wrapper.data('reverse_draw') === 'yes';
            var shapes = [];


            // Prepare SVG paths
            $elements.each(function () {

                var length;

                try {
                    length = this.getTotalLength();
                } catch (e) {
                    length = 400;
                }

                this.style.strokeDasharray = length;
                this.style.strokeDashoffset = (reverseDraw ? 0 : length) + 'px';

                jQuery(this).attr("data-length", length);
                shapes.push({ el: this, length: length });

            });

            // Every shape draws at the same time, linearly, as the page scrolls.
            var draw = {
                set progress(p) {
                    shapes.forEach(function (shape) {
                        shape.el.style.strokeDashoffset = (reverseDraw ? shape.length * p : shape.length * (1 - p)) + 'px';
                    });
                }
            };

            window.wpmozoScroll.create({
                trigger: wrapper,
                start: "top "+$wrapper.data('position_top'),
                end: "bottom bottom",
                scrub: 1,
                pin: inner,
                pinSpacing: true,
                animation: draw
            });

            if ( elementorFrontend.isEditMode() ) {
                window.wpmozoScroll.refresh();
            }

        }

    });

    elementorFrontend.elementsHandler.attachHandler(
        "wpmozo_ae_scrolling_svg",
        ScrollingSvgHandler
    );

});