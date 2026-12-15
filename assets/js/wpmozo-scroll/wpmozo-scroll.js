/**
 * WPMozo Scroll: a small scroll-driven animation helper.
 *
 * Replaces the parts of GSAP ScrollTrigger the plugin used: start and end
 * positions, pinning with pin spacing, scrub (direct or smoothed in seconds),
 * enter and leave callbacks, refresh and kill. It drives any object with a
 * writable `progress` (an Anime.js animation or timeline created with
 * `autoplay: false`), or only calls `onUpdate`.
 *
 * Position strings follow ScrollTrigger: "<element> <viewport>", each part a
 * keyword (top, center, bottom), a percentage or a pixel value, for example
 * "top 80%" or "center center". `end` may also be "+=<px>" or "+=<n>%", which
 * is relative to `start`, the percentage being of the viewport height. A
 * function may be given for either and is called again on every refresh.
 *
 * Smoothed scrub copies GSAP: on every scroll update the shown progress is
 * moved from where it is to the new target over `scrub` seconds with GSAP's
 * expo.out curve.
 *
 * @package WPMozo_Addons_Lite_For_Elementor
 * @since   1.9.1
 */
( function ( window ) {
	'use strict';

	if ( window.wpmozoScroll ) {
		return;
	}

	var document  = window.document;
	var instances = [];
	var keywords  = { top: 0, left: 0, center: 0.5, bottom: 1, right: 1 };
	var rafId     = 0;
	var resizeTimer;

	// GSAP expo.out, exactly: 1 - 2^(-10p), landing on 1.
	function expoOut( p ) {
		return p >= 1 ? 1 : 1 - Math.pow( 2, -10 * p );
	}

	function clamp( value, min, max ) {
		return value < min ? min : ( value > max ? max : value );
	}

	function scrollTop() {
		return window.pageYOffset || document.documentElement.scrollTop || 0;
	}

	function viewportHeight() {
		return window.innerHeight || document.documentElement.clientHeight;
	}

	function toElement( target ) {
		if ( ! target ) {
			return null;
		}
		if ( target.jquery ) {
			return target[0] || null;
		}
		if ( 'string' === typeof target ) {
			return document.querySelector( target );
		}
		return target;
	}

	// One part of a position, such as "top", "80%", "100px" or "center+=50", in pixels of `size`.
	function offsetToPx( value, size ) {
		var str = String( value ).trim();
		var rel = 0;
		var eq  = str.indexOf( '=' );
		if ( eq > 0 && ( '+' === str.charAt( eq - 1 ) || '-' === str.charAt( eq - 1 ) ) ) {
			rel = parseFloat( str.substr( eq + 1 ) ) || 0;
			if ( str.indexOf( '%' ) > eq ) {
				rel = rel * size / 100;
			}
			if ( '-' === str.charAt( eq - 1 ) ) {
				rel = -rel;
			}
			str = str.substr( 0, eq - 1 );
		}
		var base;
		if ( Object.prototype.hasOwnProperty.call( keywords, str ) ) {
			base = keywords[ str ] * size;
		} else if ( -1 !== str.indexOf( 'vh' ) ) {
			base = parseFloat( str ) * viewportHeight() / 100;
		} else if ( -1 !== str.indexOf( '%' ) ) {
			base = parseFloat( str ) * size / 100;
		} else {
			base = parseFloat( str ) || 0;
		}
		return base + rel;
	}

	// Absolute scroll position at which "<element> <viewport>" meet.
	function parsePosition( value, element, absTop, height ) {
		if ( 'number' === typeof value ) {
			return value;
		}
		var parts = String( value || '0' ).trim().split( /\s+/ );
		var elOffset = offsetToPx( parts[0], height );
		var vpOffset = offsetToPx( parts[1] || '0', viewportHeight() );
		return Math.round( absTop + elOffset - vpOffset );
	}

	function absoluteTop( el ) {
		return el.getBoundingClientRect().top + scrollTop();
	}

	function ScrollInstance( options ) {
		this.options   = options;
		this.trigger   = toElement( options.trigger );
		this.pin       = true === options.pin ? this.trigger : toElement( options.pin );
		this.pinSpacing = false !== options.pinSpacing;
		this.animation = options.animation || null;
		this.scrub     = options.scrub;
		this.start     = 0;
		this.end       = 0;
		this.progress  = 0;
		this.shown     = 0;
		this.isActive  = false;
		this.state     = -1; // -1 before, 0 active, 1 after.
		this.tween     = null;
		this.spacer    = null;
		this.pinState  = '';
		this.killed    = false;

		if ( this.pin ) {
			this.wrapPin();
		}
	}

	ScrollInstance.prototype.wrapPin = function () {
		var pin    = this.pin;
		var spacer = document.createElement( 'div' );
		var cs     = window.getComputedStyle( pin );

		spacer.className = 'wpmozo-pin-spacer';
		spacer.style.position   = 'relative';
		spacer.style.boxSizing  = 'border-box';
		spacer.style.margin     = cs.margin;
		spacer.style.flexGrow   = cs.flexGrow;
		spacer.style.flexShrink = cs.flexShrink;
		spacer.style.flexBasis  = cs.flexBasis;
		spacer.style.alignSelf  = cs.alignSelf;
		spacer.style.order      = cs.order;

		this.pinOriginal  = pin.getAttribute( 'style' );
		this.pinTransform = pin.style.transform || '';
		pin.parentNode.insertBefore( spacer, pin );
		spacer.appendChild( pin );
		pin.style.margin = '0';
		this.spacer = spacer;
	};

	// Put the pin back in the flow, inside a spacer of its natural size.
	ScrollInstance.prototype.resetPin = function () {
		var pin = this.pin;
		pin.style.position  = '';
		pin.style.top       = '';
		pin.style.left      = '';
		pin.style.width     = '';
		pin.style.height    = '';
		pin.style.boxSizing = '';
		pin.style.transform = this.pinTransform;
		this.spacer.style.width  = '';
		this.spacer.style.height = '';
		this.pinState = '';
	};

	ScrollInstance.prototype.refresh = function () {
		if ( this.killed ) {
			return;
		}
		if ( ! this.trigger.isConnected ) {
			this.kill();
			return;
		}
		var options = this.options;

		if ( this.pin ) {
			this.resetPin();
		}

		// Measure with the pin in its natural place: its spacer holds its spot.
		var measureEl = ( this.pin && this.pin === this.trigger ) ? this.spacer : this.trigger;
		var absTop    = absoluteTop( measureEl );
		var height    = measureEl.offsetHeight;

		var startValue = 'function' === typeof options.start ? options.start( this ) : ( options.start || 'top bottom' );
		var endValue   = 'function' === typeof options.end ? options.end( this ) : ( options.end || 'bottom top' );

		this.start = Math.max( 0, parsePosition( startValue, measureEl, absTop, height ) );

		if ( 'string' === typeof endValue && 0 === endValue.indexOf( '+=' ) ) {
			this.end = this.start + offsetToPx( endValue.substr( 2 ), viewportHeight() );
		} else {
			this.end = parsePosition( endValue, measureEl, absTop, height );
		}
		if ( this.end <= this.start ) {
			this.end = this.start + 1;
		}

		if ( this.pin ) {
			// The spacer is always in the flow, even when the pin's own CSS is sticky.
			var rect       = this.pin.getBoundingClientRect();
			var spacerRect = this.spacer.getBoundingClientRect();
			this.pinRect = {
				top: spacerRect.top + scrollTop() - this.start,
				left: spacerRect.left + ( window.pageXOffset || 0 ),
				width: rect.width,
				height: rect.height
			};
			this.spacer.style.width  = rect.width + 'px';
			this.spacer.style.height = ( rect.height + ( this.pinSpacing ? this.end - this.start : 0 ) ) + 'px';
		}

		if ( 'function' === typeof options.onRefresh ) {
			options.onRefresh( this );
		}
		this.update( true );
	};

	// Like ScrollTrigger: fixed while active; otherwise the element keeps its own
	// CSS position, and after the end it is moved down by the scroll distance.
	ScrollInstance.prototype.applyPin = function ( state ) {
		if ( ! this.pin || state === this.pinState ) {
			return;
		}
		var style = this.pin.style;
		var r     = this.pinRect;
		this.pinState = state;
		if ( 'fixed' === state ) {
			style.boxSizing = 'border-box';
			style.width     = r.width + 'px';
			style.height    = r.height + 'px';
			style.position  = 'fixed';
			style.top       = r.top + 'px';
			style.left      = r.left + 'px';
			style.transform = this.pinTransform;
		} else {
			// After the end ScrollTrigger keeps the measured size; before the start it has none.
			var keepSize    = 'after' === state;
			style.boxSizing = keepSize ? 'border-box' : '';
			style.width     = keepSize ? r.width + 'px' : '';
			style.height    = keepSize ? r.height + 'px' : '';
			style.position  = '';
			style.top       = '';
			style.left      = '';
			style.transform = this.pinTransform;
			if ( 'after' === state && this.pinSpacing ) {
				// Move the pin to the end of its spacer. A sticky pin may already be
				// there by itself, so translate only by what is missing.
				var target = this.spacer.getBoundingClientRect().top + ( this.end - this.start );
				var shift  = Math.round( ( target - this.pin.getBoundingClientRect().top ) * 100 ) / 100;
				if ( shift ) {
					style.transform = ( 'translate(0px, ' + shift + 'px) ' + this.pinTransform ).trim();
				}
			}
		}
	};

	ScrollInstance.prototype.fire = function ( name ) {
		if ( 'function' === typeof this.options[ name ] ) {
			this.options[ name ]( this );
		}
	};

	ScrollInstance.prototype.scroll = function () {
		return scrollTop();
	};

	ScrollInstance.prototype.setShown = function ( value ) {
		this.shown = value;
		if ( this.animation ) {
			this.animation.progress = value;
		}
	};

	ScrollInstance.prototype.update = function ( force ) {
		if ( this.killed ) {
			return;
		}
		if ( ! this.trigger.isConnected ) {
			this.kill();
			return;
		}
		var options  = this.options;
		var scroll   = scrollTop();
		var progress = clamp( ( scroll - this.start ) / ( this.end - this.start ), 0, 1 );
		// Active only strictly between start and end, as in ScrollTrigger.
		var state    = scroll <= this.start ? -1 : ( scroll >= this.end ? 1 : 0 );
		var prevState = this.state;
		var changed  = progress !== this.progress;

		this.progress = progress;

		if ( this.pin ) {
			this.applyPin( -1 === state ? 'before' : ( 1 === state ? 'after' : 'fixed' ) );
		}

		// Same callbacks as ScrollTrigger. A jump over the whole range fires both
		// halves in order, so classes added on enter are removed again.
		if ( state !== prevState ) {
			this.state    = state;
			this.isActive = 0 === state;
			if ( prevState < state ) {
				if ( -1 === prevState ) {
					this.fire( 'onEnter' );
				}
				if ( 1 === state ) {
					this.fire( 'onLeave' );
				}
			} else {
				if ( 1 === prevState ) {
					this.fire( 'onEnterBack' );
				}
				if ( -1 === state ) {
					this.fire( 'onLeaveBack' );
				}
			}
		}

		if ( this.scrub && 'number' === typeof this.scrub && this.scrub > 0 && ! force ) {
			if ( changed ) {
				this.tween = {
					from: this.shown,
					to: progress,
					startTime: window.performance.now(),
					duration: this.scrub * 1000
				};
				requestTick();
			}
		} else if ( changed || force ) {
			this.tween = null;
			this.setShown( progress );
		}

		// Like ScrollTrigger, onUpdate runs only when the progress changes.
		if ( changed && options.onUpdate ) {
			options.onUpdate( this );
		}
	};

	// Advance a smoothed scrub; returns true while it still runs.
	ScrollInstance.prototype.tick = function ( now ) {
		var t = this.tween;
		if ( ! t || this.killed ) {
			return false;
		}
		var p = clamp( ( now - t.startTime ) / t.duration, 0, 1 );
		this.setShown( t.from + ( t.to - t.from ) * expoOut( p ) );
		if ( p >= 1 ) {
			this.tween = null;
			return false;
		}
		return true;
	};

	ScrollInstance.prototype.kill = function () {
		if ( this.killed ) {
			return;
		}
		this.killed = true;
		this.tween  = null;
		if ( this.spacer && this.spacer.parentNode ) {
			this.spacer.parentNode.insertBefore( this.pin, this.spacer );
			this.spacer.parentNode.removeChild( this.spacer );
			if ( null === this.pinOriginal ) {
				this.pin.removeAttribute( 'style' );
			} else {
				this.pin.setAttribute( 'style', this.pinOriginal );
			}
		}
		var index = instances.indexOf( this );
		if ( -1 !== index ) {
			instances.splice( index, 1 );
		}
		if ( 'function' === typeof this.options.onKill ) {
			this.options.onKill( this );
		}
	};

	function frame( now ) {
		rafId = 0;
		var running = false;
		instances.slice().forEach( function ( instance ) {
			if ( instance.tick( now ) ) {
				running = true;
			}
		} );
		if ( running ) {
			requestTick();
		}
	}

	function requestTick() {
		if ( ! rafId ) {
			rafId = window.requestAnimationFrame( frame );
		}
	}

	function sortByDocument( a, b ) {
		var aEl = a.spacer || a.trigger;
		var bEl = b.spacer || b.trigger;
		if ( aEl === bEl ) {
			return 0;
		}
		return ( aEl.compareDocumentPosition( bEl ) & 4 ) ? -1 : 1;
	}

	function refreshAll() {
		var scroll = scrollTop();
		instances.slice().sort( sortByDocument ).forEach( function ( instance ) {
			instance.refresh();
		} );
		if ( Math.abs( scrollTop() - scroll ) > 1 ) {
			window.scrollTo( window.pageXOffset || 0, scroll );
		}
		instances.forEach( function ( instance ) {
			instance.update( true );
		} );
	}

	function onScroll() {
		instances.slice().forEach( function ( instance ) {
			instance.update( false );
		} );
	}

	window.addEventListener( 'scroll', onScroll, { passive: true } );
	window.addEventListener( 'resize', function () {
		clearTimeout( resizeTimer );
		resizeTimer = setTimeout( refreshAll, 200 );
	} );
	window.addEventListener( 'load', refreshAll );

	window.wpmozoScroll = {
		/**
		 * Create a scroll instance.
		 *
		 * @param {Object} options trigger, pin, pinSpacing, start, end, scrub,
		 *                         animation, onEnter, onLeave, onEnterBack,
		 *                         onLeaveBack, onUpdate, onRefresh, onKill.
		 * @return {ScrollInstance}
		 */
		create: function ( options ) {
			var instance = new ScrollInstance( options || {} );
			if ( ! instance.trigger ) {
				return instance;
			}
			instances.push( instance );
			refreshAll();
			return instance;
		},

		/** Measure every instance again, top of the page first. */
		refresh: refreshAll,

		/** @return {ScrollInstance[]} */
		getAll: function () {
			return instances.slice();
		},

		/** Kill every instance whose trigger is `element` or inside it. */
		killWithin: function ( element ) {
			var el = toElement( element );
			instances.slice().forEach( function ( instance ) {
				if ( el && ( el === instance.trigger || el.contains( instance.trigger ) ) ) {
					instance.kill();
				}
			} );
		},

		/** GSAP's expo.out, exposed for widgets that need the same curve. */
		expoOut: expoOut
	};
}( window ) );
