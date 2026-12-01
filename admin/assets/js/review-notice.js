/**
 * WPMozo Addons Lite for Elementor: review request and email opt-in notice.
 *
 * Feature documentation: docs/features/review-notice.md
 * Markup, options and AJAX actions live in
 * admin/class-wpmozo-addons-lite-for-elementor-review-notice.php.
 *
 * ES5 only, with APIs that work in jQuery 1.12 and 3.x: the plugin supports
 * WordPress 5.3+, and WordPress up to 5.7 still supported Internet Explorer 11.
 *
 * @since 1.9.1
 */
( function ( window, document, $ ) {
	'use strict';

	var config = window.wpmozoAeLiteReviewNotice;

	if ( ! $ || ! config ) {
		return;
	}

	var BODY_SELECTOR = '.wpmozo-ae-lite-review-notice__body';
	var dismissSent = false;
	var subscribing = false;
	var legacyListener = null;

	function request( data ) {
		data._ajax_nonce = config.nonce;
		return $.ajax( {
			url: config.ajaxUrl,
			type: 'POST',
			data: data,
			dataType: 'json'
		} );
	}

	// Sends at most one dismissal per page view; returns false if one was sent.
	function sendDismiss( choice ) {
		if ( dismissSent ) {
			return false;
		}
		dismissSent = true;
		request( { action: config.dismissAction, choice: choice } );
		return true;
	}

	// Only an explicit isTrusted === false counts as a scripted click (IE11 has no isTrusted).
	function isScriptedClick( event ) {
		var original = event && event.originalEvent ? event.originalEvent : event;
		return !! original && false === original.isTrusted;
	}

	function getNoticesDispatch() {
		var wp = window.wp;
		return wp && wp.data && wp.data.dispatch ? wp.data.dispatch( 'core/notices' ) : null;
	}

	function removeLegacyListener() {
		if ( legacyListener ) {
			document.removeEventListener( 'click', legacyListener, true );
			legacyListener = null;
		}
	}

	function hideNotice() {
		var dispatch;
		var $notice;

		if ( 'block-editor' === config.mode ) {
			// removeNotice() never calls onDismiss, so no second request is sent.
			removeLegacyListener();
			dispatch = getNoticesDispatch();
			if ( dispatch ) {
				dispatch.removeNotice( config.noticeId );
			}
			return;
		}

		$notice = $( '#' + config.noticeId );
		$notice.fadeTo( 100, 0, function () {
			$notice.slideUp( 100, function () {
				$notice.remove();
			} );
		} );
	}

	function trim( value ) {
		return String( value ).replace( /^\s+|\s+$/g, '' );
	}

	function isValidEmail( input, value ) {
		if ( '' === value ) {
			return false;
		}
		if ( input && 'function' === typeof input.checkValidity ) {
			return input.checkValidity();
		}
		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( value );
	}

	function errorCode( xhr ) {
		var json = xhr ? xhr.responseJSON : null;
		if ( ! json && xhr && xhr.responseText ) {
			try {
				json = JSON.parse( xhr.responseText );
			} catch ( e ) {
				json = null;
			}
		}
		return json && json.data && json.data.code ? json.data.code : '';
	}

	function showStatus( $status, message ) {
		$status.empty().append( $( '<p></p>' ).text( message ) );
	}

	// Maybe later, I already did, Don't ask again.
	$( document ).on( 'click', BODY_SELECTOR + ' [data-wpmozo-review-choice]', function ( event ) {
		event.preventDefault();
		if ( sendDismiss( $( this ).attr( 'data-wpmozo-review-choice' ) ) ) {
			hideNotice();
		}
	} );

	// Classic screens: core adds the close button and removes the notice;
	// this only saves the choice, with the same rule as Maybe later.
	if ( 'classic' === config.mode ) {
		$( document ).on( 'click', '#' + config.noticeId + ' .notice-dismiss', function ( event ) {
			if ( ! isScriptedClick( event ) ) {
				sendDismiss( 'later' );
			}
		} );
	}

	// Send me tips.
	$( document ).on( 'submit', BODY_SELECTOR + ' form', function ( event ) {
		var $form = $( this );
		var $section = $form.closest( '.wpmozo-ae-lite-review-notice__subscribe' );
		var $input = $form.find( 'input[type="email"]' );
		var $button = $form.find( 'button[type="submit"]' );
		var $spinner = $form.find( '.spinner' );
		var $status = $section.find( '.wpmozo-ae-lite-review-notice__status' );
		var email = trim( $input.val() );

		event.preventDefault();

		if ( subscribing ) {
			return;
		}

		$input.val( email );
		if ( ! isValidEmail( $input.get( 0 ), email ) ) {
			$input.attr( 'aria-invalid', 'true' );
			showStatus( $status, config.i18n.invalidEmail );
			$input.trigger( 'focus' );
			return;
		}

		function finish() {
			subscribing = false;
			$spinner.removeClass( 'is-active' );
			$section.removeAttr( 'aria-busy' );
		}

		function fail( code ) {
			finish();
			$input.prop( 'readonly', false );
			$button.prop( 'disabled', false );
			if ( 'invalid_email' === code ) {
				$input.attr( 'aria-invalid', 'true' );
				showStatus( $status, config.i18n.invalidEmail );
			} else {
				showStatus( $status, config.i18n.error );
			}
			$input.trigger( 'focus' );
		}

		subscribing = true;
		$input.removeAttr( 'aria-invalid' ).prop( 'readonly', true );
		$button.prop( 'disabled', true );
		$spinner.addClass( 'is-active' );
		$section.attr( 'aria-busy', 'true' );
		$status.empty();

		request( { action: config.subscribeAction, email: email } )
			.done( function ( response ) {
				if ( response && true === response.success ) {
					finish();
					$section.children().not( $status ).remove();
					showStatus( $status, config.i18n.done );
					$status.trigger( 'focus' );
					return;
				}
				fail( response && response.data ? response.data.code : '' );
			} )
			.fail( function ( xhr ) {
				fail( errorCode( xhr ) );
			} );
	} );

	// WordPress 5.3-5.8: the editor never calls onDismiss, so listen for a real
	// click on the close button of this notice only. Capture phase runs before
	// the editor removes the notice.
	function addLegacyListener() {
		legacyListener = function ( event ) {
			var $notice;

			if ( dismissSent || isScriptedClick( event ) ) {
				return;
			}
			if ( ! $( event.target ).closest( '.components-notice__dismiss' ).length ) {
				return;
			}
			$notice = $( event.target ).closest( '.components-notice' );
			if ( ! $notice.length || ! $notice.find( BODY_SELECTOR ).length ) {
				return;
			}
			removeLegacyListener();
			sendDismiss( 'later' );
		};
		document.addEventListener( 'click', legacyListener, true );
	}

	// Block editor screens: show the server-built body through core/notices.
	function showEditorNotice() {
		var template = document.getElementById( config.templateId );
		var dispatch = getNoticesDispatch();
		var options;

		if ( ! template || ! dispatch ) {
			return;
		}

		options = {
			id: config.noticeId,
			isDismissible: true,
			__unstableHTML: true,
			speak: false
		};

		if ( '1' === config.legacyEditorDismiss ) {
			addLegacyListener();
		} else {
			options.onDismiss = function () {
				sendDismiss( 'later' );
			};
		}

		dispatch.createNotice( 'info', template.innerHTML, options );
	}

	if ( 'block-editor' === config.mode ) {
		if ( window.wp && window.wp.domReady ) {
			window.wp.domReady( showEditorNotice );
		} else {
			$( showEditorNotice );
		}
	}
}( window, document, window.jQuery ) );
