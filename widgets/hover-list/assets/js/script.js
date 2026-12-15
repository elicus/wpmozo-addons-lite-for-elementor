( function ( $ ) {
    $( window ).on( "elementor/frontend/init", function () {
        var WPMOZOHoverList = elementorModules.frontend.handlers.Base.extend( {
            bindEvents: function () {
                this.change();
            },
            change: function () {
				//jQuery( document ).ready( function($) {
					//$( '.wpmozo_hover_list' ).each(function () {
						const $this = this.$element.find('.wpmozo_hover_list');
						wpmozo_init_hover_list( $this )
					//} );
				//} ); // Over document ready.
				// Init hover list.
				function wpmozo_init_hover_list( thisObj ) {
					let $cursor = thisObj.find( '.wpmozo_hover_list_cursor' ).eq(0);
					let cursor  = $cursor[0];
					if ( ! cursor || ! window.anime ) {
						return;
					}

					// Read the stylesheet transform once, as GSAP did: keep its
					// translation and animate only the scale on top of it.
					let matrix = window.getComputedStyle( cursor ).transform;
					let values = ( matrix && 'none' !== matrix ) ? matrix.replace( /^matrix\(|\)$/g, '' ).split( ',' ).map( parseFloat ) : [ 1, 0, 0, 1, 0, 0 ];
					let state  = {
						scale: Math.sqrt( values[0] * values[0] + values[1] * values[1] ) || 1,
						opacity: parseFloat( window.getComputedStyle( cursor ).opacity ) || 0
					};
					let translate = 'translate3d(' + ( values[4] || 0 ) + 'px, ' + ( values[5] || 0 ) + 'px, 0px) ';
					let render = function () {
						cursor.style.transform  = translate + 'scale(' + state.scale + ', ' + state.scale + ')';
						cursor.style.opacity    = state.opacity;
						cursor.style.visibility = 0 === state.opacity ? 'hidden' : 'inherit';
					};
					// GSAP's default ease, power1.out, is Anime.js outQuad.
					let fade = function ( scale, opacity ) {
						window.anime.animate( state, { scale: scale, opacity: opacity, duration: 300, ease: 'outQuad', onRender: render } );
					};
					let follow = function ( left, top ) {
						window.anime.animate( cursor, { left: left, top: top, duration: 500, delay: 30, ease: 'outQuad' } );
					};
					// Set the background hover effect.
					thisObj.find( '.wpmozo_hover_list_item' ).each( function() {
						let imageUrl = jQuery( this ).find( '.wpmozo_hover_list_item_wrapper' ).attr( 'data-image' );
						jQuery( this ).hover( function () {
							$cursor.css( 'background-image', 'url(' + imageUrl + ')' );
						} );
					} );
					let $overlays = thisObj.find( '.wpmozo_hover_list_item_inner' );
					$overlays.on( 'mousemove', function (e) {
						fade( 1, 1 );
						follow( e.clientX + 'px', e.clientY + 'px' );
					} );
					// Adjust 768 to your breakpoint.
					if ( window.innerWidth <= 767 ) {
						$overlays.on( 'mousemove', function() {
							follow( '50%', '50%' );
						} );
					}
					$overlays.on( 'mouseout', function () {
						fade( 0.1, 0 );
					} );
				}							
			},
		} );
		elementorFrontend.elementsHandler.attachHandler( "wpmozo_ae_hover_list", WPMOZOHoverList );
	} );
} )( jQuery );