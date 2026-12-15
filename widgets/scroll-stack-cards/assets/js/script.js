( function ( $ ) {
    $( window ).on( "elementor/frontend/init", function () {
        var WPMOZOScrollStackCards = elementorModules.frontend.handlers.Base.extend( {
            bindEvents: function () {
                this.change();
            },
            change: function () {
				jQuery( document ).ready( function($) {
					if ( $( '.wpmozo_scroll_stack_cards' ).length > 0 && window.anime && window.wpmozoScroll ) {
						$( document ).find('.wpmozo_scroll_stack_cards').each( function() {
							let thisObj = $( this );
							let wrapObj = thisObj.find( '.wpmozo_scroll_stack_cards_wrapper' );
							if ( 'horizontal' === wrapObj.data( 'layout' ) ) {
								if ( wpmozoIsLargeScreen() ) {
									wpmozoInitHorizontalScrollStackCards( thisObj );
								} else {
									wrapObj.find( '.wpmozo_scroll_stack_cards_item' ).css( {
										width    : '100%',
										position : 'relative',
										left     : 'auto'
									} );
								}
							} else {
								if ( wpmozoIsLargeScreen() ) {
									wpmozoInitVerticalScrollStackCards( thisObj );
								}
							}
						} );
				
						// On windows resize.
						$( window ).on( 'resize', () => {
							$( document ).find('.wpmozo_scroll_stack_cards').each( function() {
								let thisObj = $( this );
								let wrapObj = thisObj.find( '.wpmozo_scroll_stack_cards_wrapper' );
								if ( 'horizontal' === wrapObj.data( 'layout' ) ) {
									if ( wpmozoIsLargeScreen() ) {
										wpmozoInitHorizontalScrollStackCards( thisObj );
									} else {
										wrapObj.find( '.wpmozo_scroll_stack_cards_item' ).css( {
											width    : '100%',
											position : 'relative',
											left     : 'auto'
										} );
									}
								} else {
									if ( wpmozoIsLargeScreen() ) {
										wpmozoInitVerticalScrollStackCards( thisObj );
									} else {
										// Kill if already init.
										window.wpmozoScroll.killWithin( wrapObj[0] );
										wrapObj.css( {
											height: 'auto'
										} );
									}
									window.wpmozoScroll.refresh();
								}
							} );
						} );
				
						// Refresh after a while.
						setTimeout( () => window.wpmozoScroll.refresh(), 300 );
					}
				} ); // Document ready over.
				
				// Init vertical scroll stack cards.
				function wpmozoInitVerticalScrollStackCards( thisObj ) {
				
					let viewportHeight = window.innerHeight;
					let $wrapper    = thisObj.find( '.wpmozo_scroll_stack_cards_wrapper' )
					let items       = $wrapper.find( '.wpmozo_scroll_stack_cards_item' );
				
					// Kill if already init.
					window.wpmozoScroll.killWithin( $wrapper[0] );
				
					let fullHeights = items.map( (index, element ) => element.scrollHeight ).get();
				
					let targetHeights = items.map((i, item) => {
						let icon           = item.querySelector( '.wpmozo_scroll_stack_cards_icon_wrapper' );
						let title          = item.querySelector( '.wpmozo_scroll_stack_cards_title_wrap' );
						let contentWrapper = item.querySelector( '.wpmozo_scroll_stack_cards_content_wrapper' );

						let iconHeight        = ( icon ) ? icon.offsetHeight : 0;
						let titleHeight       = ( title ) ? $(title).find('.wpmozo_scroll_stack_cards_title').outerHeight(true) : 0;
						let itemPaddingTop    = parseFloat( window.getComputedStyle( item ).paddingTop ) || 0;
						let contentPaddingTop = contentWrapper
							? parseFloat( window.getComputedStyle( contentWrapper ).paddingTop ) || 0
							: 0;
						let contentMarginTop = contentWrapper
							? parseFloat( window.getComputedStyle( contentWrapper ).marginTop ) || 0
							: 0;

						return iconHeight + titleHeight + itemPaddingTop + contentPaddingTop + contentMarginTop;
					}).get();

					let collapsedHeights = fullHeights.map((h, i) => i === items.length - 1 ? h : targetHeights[i]);

				
					let collapsedTotal = collapsedHeights.reduce((acc, h) => acc + h, 0);
					let fullTotal = fullHeights.reduce((acc, h) => acc + h, 0);
					let totalScroll = fullTotal - collapsedTotal;
					if (totalScroll < viewportHeight * 1.5) {
						totalScroll = viewportHeight * 1.5;
					}
				
					let sectionHeight = collapsedTotal + totalScroll;
						$wrapper.css( 'height', `${sectionHeight}px` );
				
					const startPosition    = $wrapper.data( 'animation_start_element_pos' ) || 'top';
					const viewportPosition = $wrapper.data( 'animation_start_viewport_pos' ) || 'top';
				
					// Scroll-driven timeline; each card collapses for 1.1 s after the last.
					let tl = anime.createTimeline( { autoplay: false } );
				
					items.each( ( i, item ) => {
						if ( i !== items.length - 1 ) {
							let icon           = item.querySelector( '.wpmozo_scroll_stack_cards_icon_wrapper' );
							let title          = item.querySelector( '.wpmozo_scroll_stack_cards_title_wrap' );
							let contentWrapper = item.querySelector( '.wpmozo_scroll_stack_cards_content_wrapper' );
				
							let targetHeight = 60;
							if ( title ) {
								let iconHeight        = ( icon ) ? icon.offsetHeight : 0;
								let titleHeight       = ( title ) ? $(title).find('.wpmozo_scroll_stack_cards_title').outerHeight(true) : 0;
								let itemPaddingTop    = parseFloat( window.getComputedStyle( item ).paddingTop ) || 0;
								let contentPaddingTop = contentWrapper
									? parseFloat( window.getComputedStyle( contentWrapper ).paddingTop ) || 0
								: 0;

								let contentMarginTop = contentWrapper
									? parseFloat( window.getComputedStyle( contentWrapper ).marginTop ) || 0
								: 0;
				
								targetHeight = iconHeight + titleHeight + itemPaddingTop + contentPaddingTop + contentMarginTop;
							}
				
							// GSAP's default ease, power1.out, is Anime.js outQuad. fromTo showed the start height at once.
							anime.utils.set( item, { height: fullHeights[i] + 'px' } );
							tl.add( item, {
								height: [ fullHeights[i] + 'px', targetHeight + 'px' ],
								duration: 1100,
								ease: 'outQuad'
							} );
							// For smoothness in firefox.
							// tl.set( item, { height: fullHeights[i] } );
							// tl.to( item, {
							// 	height: targetHeight,
							// 	duration: 1.1,
							// 	ease: 'none'
							// } );
						}
					} );

					window.wpmozoScroll.create( {
						trigger: $wrapper[0],
						start: `${startPosition} ${viewportPosition}`,
						end: `+=${totalScroll}`,
						scrub: 1.1,
						pin: $wrapper.find( '.wpmozo_scroll_stack_cards_items' )[0],
						pinSpacing: true,
						animation: tl
					} );
				}
				
				// Init horizontal scroll stack cards.
				function wpmozoInitHorizontalScrollStackCards( thisObj ) {
					let $wrapper        = thisObj.find( '.wpmozo_scroll_stack_cards_wrapper' ),
						$cardsContainer = $wrapper.find( '.wpmozo_scroll_stack_cards_items' ),
						$panels         = $cardsContainer.find( '.wpmozo_scroll_stack_cards_item' ),
						totalPanels     = $panels.length,
						initialVisible  = 3,
						wrapperWidth    = $wrapper.outerWidth(),
						fullPanelWidth  = wrapperWidth / initialVisible;
				
					// Kill if already init.
					window.wpmozoScroll.killWithin( $wrapper[0] );
				
					$cardsContainer.css( {
						display  : "flex",
						position : "relative",
						width    : "max-content"
					} );
				
					$panels.each( ( i, el ) => {
						// GSAP 3.12 ignored the maxWidth this line also set, so only flexShrink applies.
						el.style.flexShrink = '0';
					} );	
					
					const scrollLength     = ( totalPanels - initialVisible + 1 ) * fullPanelWidth;
					const startPosition    = $wrapper.data( 'animation_start_element_pos' ) || 'top';
					const viewportPosition = $wrapper.data( 'animation_start_viewport_pos' ) || 'top';
					const collapsedWidth   = parseInt( $wrapper.data( 'collapsed_width' ), 10 ) || 200;
				
					// Scroll-driven timeline. GSAP's labels become offsets: every step
					// lasts 0.5 s (GSAP's default duration), then the final expand.
					const tl = anime.createTimeline( { autoplay: false } );
					const stepMs = 500;
				
					for ( let step = 1; step <= totalPanels - initialVisible; step++ ) {
						$panels.each((index, el) => {
							let newWidth;
							if ( index < step ) {
								newWidth = collapsedWidth;
							} else if ( index >= step && index < step + initialVisible ) {
								newWidth = fullPanelWidth;
							} else {
								newWidth = collapsedWidth;
							}
				
							tl.add( el, { width: newWidth + 'px', duration: stepMs, ease: 'linear' }, ( step - 1 ) * stepMs );
						} );
					}
				
					const finalExpand = Math.max( 0, totalPanels - initialVisible ) * stepMs;
					$panels.each( (index, el) => {
						let newWidth;
						if ( index === totalPanels - 1 ) {
							const collapsedTotal = ( totalPanels - 1 ) * collapsedWidth;
							newWidth = wrapperWidth - collapsedTotal;
							if ( newWidth < collapsedWidth ) newWidth = collapsedWidth;
						} else {
							newWidth = collapsedWidth;
						}
				
						// GSAP power2.out is Anime.js outCubic.
						tl.add( el, {
							width: newWidth + 'px',
							duration: 800,
							ease: 'outCubic'
						}, finalExpand );
					} );

					window.wpmozoScroll.create( {
						trigger: $wrapper[0],
						start: `${startPosition} ${viewportPosition}`,
						end: `+=${scrollLength}`,
						scrub: 1.5,
						pin: true,
						animation: tl
					} );
				}
				
				// Check is large screen.
				function wpmozoIsLargeScreen() {
					return window.innerWidth > 980;
				}				
			},
		} );
		elementorFrontend.elementsHandler.attachHandler( "wpmozo_ae_scroll_stack_cards", WPMOZOScrollStackCards );
	} );
} )( jQuery );
