/**
 * Before After Slider widget.
 *
 * Starts the twentytwenty comparison slider with the options the widget prints
 * in its data-wpmozo-before-after attribute (see before-after-slider.php).
 *
 * Source of script.min.js (build: terser script.js -c -m -o script.min.js).
 */
( function ( $ ) {
	$( window ).on( 'elementor/frontend/init', function () {
		const WPMOZOBeforeAfterSlider = elementorModules.frontend.handlers.Base.extend( {
			bindEvents: function () {
				this.change();
			},
			change: function () {
				const $wrapper = this.$element.find( '.wpmozo-ale-before-after-image-wrapper' ).first();
				const raw = $wrapper.attr( 'data-wpmozo-before-after' );

				// Already started (the library adds this class), or nothing to start.
				if ( ! raw || $wrapper.hasClass( 'twentytwenty-container' ) || typeof $.fn.twentytwenty !== 'function' ) {
					return;
				}

				let options;
				try {
					options = JSON.parse( raw );
				} catch ( e ) {
					return;
				}

				$wrapper.twentytwenty( options );
			},
		} );

		elementorFrontend.elementsHandler.attachHandler( 'wpmozo_ae_before_after_slider', WPMOZOBeforeAfterSlider );
	} );
} )( jQuery );
