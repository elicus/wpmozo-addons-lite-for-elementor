/**
 * Category image field on the Posts > Categories screens.
 *
 * Opens the media library to pick a category image, removes it, and clears
 * the field after a new category is added with AJAX.
 *
 * Source of category-media-upload.min.js (build: terser category-media-upload.js -c -m -o category-media-upload.min.js).
 */
jQuery( document ).ready( function ( $ ) {
	// Pick an image from the media library.
	$( '.wpmozo_upload_category_image_button' ).on( 'click', function ( event ) {
		event.preventDefault();

		const $button = $( this );
		const mediaFrame = wp.media( {
			title: wpmozoMediaUploadObj.frame_title,
			button: { text: wpmozoMediaUploadObj.upload_button_text },
			multiple: false,
			library: { type: 'image' },
		} );

		mediaFrame.on( 'select', function () {
			const attachment = mediaFrame.state().get( 'selection' ).first().toJSON();
			const $field = $button.closest( 'td, .form-field' );

			$field.find( '#wpmozo_category_thumbnail' ).val( attachment.id );
			$field.find( '#wpmozo_category_thumbnail_preview img' ).attr( 'src', attachment.url );

			if ( attachment.id ) {
				$field.find( '.wpmozo_remove_category_image_button' ).show();
			}
		} );

		mediaFrame.open();
	} );

	// Remove the image and show the placeholder again.
	$( '.wpmozo_remove_category_image_button' ).on( 'click', function () {
		const $field = $( this ).closest( 'td, .form-field' );

		$field.find( '#wpmozo_category_thumbnail_preview img' ).attr( 'src', wpmozoMediaUploadObj.placeholder_image );
		$field.find( '#wpmozo_category_thumbnail' ).val( '' );
		$( this ).hide();

		return false;
	} );

	// After a category is added with AJAX, reset the image field for the next one.
	$( document ).ajaxComplete( function ( event, xhr, settings ) {
		if ( ! xhr || 4 !== xhr.readyState || 200 !== xhr.status || ! settings.data || settings.data.indexOf( 'action=add-tag' ) < 0 ) {
			return;
		}

		const response = wpAjax.parseAjaxResponse( xhr.responseXML, 'ajax-response' );
		if ( ! response || response.errors ) {
			return;
		}

		$( '#wpmozo_category_thumbnail_preview' ).find( 'img' ).attr( 'src', wpmozoMediaUploadObj.placeholder_image );
		$( '#wpmozo_category_thumbnail' ).val( '' );
		$( '.wpmozo_remove_category_image_button' ).hide();
	} );
} );
