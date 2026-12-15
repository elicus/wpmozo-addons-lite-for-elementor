( function ( $ ) {
    $( window ).on( "elementor/frontend/init", function () {
        var WPMOZOHorizontalScrollingPosts = elementorModules.frontend.handlers.Base.extend( {
            bindEvents: function () {
                this.change();
            },
            change: function () {
            	const $this = this.$element.find('.wpmozo_horizontal_scrolling_posts')
				if ( $this.length > 0 && window.wpmozoScroll ) {
					$this.each( function() {
						let $section         = $( this ),
							$container       = $section.find('.wpmozo_sticky_posts_wrapper'),
							$scroller        = $section.find( '.wpmozo_sticky_posts_scroller' ),
							scrollableWidth  = $container[0].scrollWidth,
							visibleWidth     = $container.outerWidth(),
							totalScroll      = scrollableWidth - visibleWidth;
			
						let triggerPosition  = $container.data( 'animation_start_element_pos' ) || 'center',
							viewPortPosition = $container.data( 'animation_start_viewport_pos' ) || 'center',
							container        = $container[0];

						// Pin the scroller and slide the posts left as the page scrolls.
						window.wpmozoScroll.create( {
							trigger: $scroller[0],
							pin: true,
							start: `${triggerPosition} ${viewPortPosition}`,
							scrub: true,
							end: () => `+=${totalScroll}`,
							onUpdate: ( self ) => {
								container.style.transform = 'translate3d(' + ( -totalScroll * self.progress ) + 'px, 0px, 0px)';
							}
						} );
					} );
				}
			},
		} );
		elementorFrontend.elementsHandler.attachHandler( "wpmozo_ae_horizontal_scrolling_posts", WPMOZOHorizontalScrollingPosts );
	} );
} )( jQuery );
