( function ( $ ) {
    $( window ).on( "elementor/frontend/init", function () {
        var WPMOZOLogoSlider = elementorModules.frontend.handlers.Base.extend( {
            bindEvents: function () {
                this.change();
            },
            change: function () {
                let $winWidth = $( window ).width();
                let $this = this.$element;
                wpmozo_ae_logo_slider_init( $this );
                if ( $this.length > 0 ) {
                    $this.each( function () {
                        let $arrows = $this.find( ".wpmozo_swiper_navigation" ).data();
                        if ( $arrows ) {
                            if ( $winWidth > 980 && typeof $arrows.arrows_desktop !== "undefined" ) {
                                wpmozo_ae_remove_arrows_classes( $this.find( ".wpmozo_swiper_navigation" ) );
                                $this.find( ".wpmozo_swiper_navigation" ).addClass( "wpmozo_arrows_" + $arrows.arrows_desktop );
                            } else
                            if ( $winWidth < 981 && $winWidth > 769 && typeof $arrows.arrows_tablet !== "undefined" ) {
                                wpmozo_ae_remove_arrows_classes( $this.find( ".wpmozo_swiper_navigation" ) );
                                $this.find( ".wpmozo_swiper_navigation" ).addClass( "wpmozo_arrows_" + $arrows.arrows_tablet );
                            } else
                            if ( $winWidth < 768 && typeof $arrows.arrows_phone !== "undefined" ) {
                                wpmozo_ae_remove_arrows_classes( $this.find( ".wpmozo_swiper_navigation" ) );
                                $this.find( ".wpmozo_swiper_navigation" ).addClass( "wpmozo_arrows_" + $arrows.arrows_phone );
                            } else {
                                wpmozo_ae_remove_arrows_classes( $this.find( ".wpmozo_swiper_navigation" ) );
                                $this.find( ".wpmozo_swiper_navigation" ).addClass( "wpmozo_arrows_" + $arrows.arrows_desktop );
                            }
                        }
                    } );
                }
                $( window ).resize( function () {
                    let $winWidth = $( window ).width();
                    if ( $this.find( ".wpmozo_swiper_layout" ).length > 0 ) {
                        $this
                            .find( ".wpmozo_swiper_layout" )
                            .each( function () {
                                let $arrows = $( this ).find( ".wpmozo_swiper_navigation" ).data();
                                if ( $arrows ) {
                                    if ( $winWidth > 980 && typeof $arrows.arrows_desktop !== "undefined" ) {
                                        wpmozo_ae_remove_arrows_classes( $( this ).find( ".wpmozo_swiper_navigation" ) );
                                        $( this )
                                            .find( ".wpmozo_swiper_navigation" )
                                            .addClass( "wpmozo_arrows_" + $arrows.arrows_desktop );
                                    }
                                    if ( $winWidth < 981 && typeof $arrows.arrows_tablet !== "undefined" ) {
                                        wpmozo_ae_remove_arrows_classes( $( this ).find( ".wpmozo_swiper_navigation" ) );
                                        $( this )
                                            .find( ".wpmozo_swiper_navigation" )
                                            .addClass( "wpmozo_arrows_" + $arrows.arrows_tablet );
                                    }
                                    if ( $winWidth < 768 && typeof $arrows.arrows_phone !== "undefined" ) {
                                        wpmozo_ae_remove_arrows_classes( $( this ).find( ".wpmozo_swiper_navigation" ) );
                                        $( this )
                                            .find( ".wpmozo_swiper_navigation" )
                                            .addClass( "wpmozo_arrows_" + $arrows.arrows_phone );
                                    }
                                }
                            } );
                    }
                } );
                function wpmozo_ae_get_arrows_classes() {
                    return [ 
                        "wpmozo_arrows_top_left",
                        "wpmozo_arrows_top_center",
                        "wpmozo_arrows_top_right",
                        "wpmozo_arrows_bottom_left",
                        "wpmozo_arrows_bottom_center",
                        "wpmozo_arrows_bottom_right",
                        "wpmozo_arrows_outside",
                        "wpmozo_arrows_inside",
                    ];
                }
                function wpmozo_ae_remove_arrows_classes( $element ) {
                    let $arrowClasses = wpmozo_ae_get_arrows_classes();
                    $element.removeClass( $arrowClasses.join( " " ) );
                }
                let a = $this;
                if( true === a.hasClass( "wpmozo_ae_equal_height" ) ){
                    let b = [  ];
                    let c = 0;
                    let d = a.find( ".swiper-wrapper" );
                    d.children().each( function(){
                        b[ c ] = $( this ).height();
                        c++;
                    } );
                    d.children().each( function(){
                        $( this ).height( Math.max.apply( Math,b ) );
                    } );
                }
            },
        } );
        elementorFrontend.elementsHandler.attachHandler( "wpmozo_ae_logo_slider", WPMOZOLogoSlider );
    } );

    /**
     * Start the Swiper slider of one Logo Slider widget.
     *
     * The options come from the data-wpmozo-swiper attribute that the widget
     * prints (see wpmozo_ae_get_slider_options() in logo-slider.php).
     */
    function wpmozo_ae_logo_slider_init( $widget ) {
        const $container = $widget.find( ".swiper-container" ).first();
        const raw = $container.attr( "data-wpmozo-swiper" );
        if ( ! raw || typeof Swiper === "undefined" ) {
            return;
        }

        let options;
        try {
            options = JSON.parse( raw );
        } catch ( e ) {
            return;
        }

        const orderClass = ".elementor-element-" + $widget.data( "id" );
        const pauseOnHover = options.wpmozoPauseOnHover;
        const stopAtEnd = options.wpmozoStopAtEnd;
        delete options.wpmozoPauseOnHover;
        delete options.wpmozoStopAtEnd;

        if ( options.navigation ) {
            options.navigation = {
                nextEl: orderClass + " .swiper-button-next",
                prevEl: orderClass + " .swiper-button-prev",
            };
        }
        if ( options.pagination ) {
            options.pagination.el = orderClass + " .swiper-pagination";
        }

        // The editor renders the widget again after every change: never keep two sliders on one element.
        if ( $container[ 0 ].swiper ) {
            $container[ 0 ].swiper.destroy( true, true );
        }

        const slider = new Swiper( $container[ 0 ], options );

        if ( pauseOnHover ) {
            $container.on( "mouseenter", function () {
                if ( slider.autoplay && typeof slider.autoplay.stop === "function" ) {
                    slider.autoplay.stop();
                }
            } );
            $container.on( "mouseleave", function () {
                if ( slider.autoplay && typeof slider.autoplay.start === "function" ) {
                    slider.autoplay.start();
                }
            } );
        }
        if ( stopAtEnd ) {
            slider.on( "reachEnd", function () {
                slider.autoplay = false;
            } );
        }
    }
} )( jQuery );