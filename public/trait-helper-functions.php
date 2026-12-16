<?php
namespace WPMOZO\HelperTraits;

use Elementor\Plugin;

// if this file is called directly, abort.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

trait Wpmozo_Ae_Helper_Functions {
	/**
	 * Get woocommerce category thumbnail.
	 *
	 * @since  2.0.0
	 * @return string
	 */
    public static function wpmozo_ae_woocommerce_category_thumbnail( $category, $size = 'woocommerce_thumbnail' ) {
        $dimensions           = wc_get_image_size( $size );
        $thumbnail_id         = get_term_meta( $category->term_id, 'thumbnail_id', true );

        if ( $thumbnail_id ) {
            $image        = wp_get_attachment_image_src( $thumbnail_id, $size );
            $image        = is_array( $image ) ? $image[0] : wc_placeholder_img_src();
            $image_srcset = function_exists( 'wp_get_attachment_image_srcset' ) ? wp_get_attachment_image_srcset( $thumbnail_id, $size ) : false;
            $image_sizes  = function_exists( 'wp_get_attachment_image_sizes' ) ? wp_get_attachment_image_sizes( $thumbnail_id, $size ) : false;
        } else {
            $image        = wc_placeholder_img_src();
            $image_srcset = false;
            $image_sizes  = false;
        }

        if ( $image ) {
            // Prevent esc_url from breaking spaces in urls for image embeds.
            // Ref: https://core.trac.wordpress.org/ticket/23605.
            $image = str_replace( ' ', '%20', $image );

            // Add responsive image markup if available.
            if ( $image_srcset && $image_sizes ) {
                return '<img src="' . esc_url( $image ) . '" alt="' . esc_attr( $category->name ) . '" width="' . esc_attr( $dimensions['width'] ) . '" height="' . esc_attr( $dimensions['height'] ) . '" srcset="' . esc_attr( $image_srcset ) . '" sizes="' . esc_attr( $image_sizes ) . '" />';
            } else {
                return '<img src="' . esc_url( $image ) . '" alt="' . esc_attr( $category->name ) . '" width="' . esc_attr( $dimensions['width'] ) . '" height="' . esc_attr( $dimensions['height'] ) . '" />';
            }
        }
    }
	/**
	 * Get reading time
	 *
	 * @since  1.0.0
	 * @return string
	 */
	public static function wpmozo_ae_reading_time() {
		global $post;
		$content     = get_post_field( 'post_content', $post->ID );
		$word_count  = str_word_count( wp_strip_all_tags( $content ) );
		$readingtime = ceil( $word_count / 260 );
		return $readingtime;
	}
    /**
	 * Function to get a list of pages as options.
	 *
	 * @since    1.0.0
	 */
	public static function wpmozo_ae_get_pages_as_options() {
		$pages        = get_pages();
		$page_options = array();
		global $post;

		$current_post_id = $post->ID;

		// Add the "Select Page" option with an empty value as the first item.
		$page_options[0] = esc_html__( 'Select Page', 'wpmozo-addons-lite-for-elementor' );

		foreach ( $pages as $page ) {
			if ( $current_post_id !== $page->ID ) {
				$page_options[ $page->ID ] = $page->post_title;
			}
		}
		return $page_options;
	}
	/**
	 * Get blog category list.
	 *
	 * @since 1.9.0
	 */
	public static function wpmozo_get_blog_posts_categories() {
		$terms           = get_terms(
			array(
				'taxonomy'   => 'category',
				'hide_empty' => false,
			)
		);
		$dynamic_options = array();
		if ( ! empty( $terms ) && ! is_wp_error( $terms ) ) {
			foreach ( $terms as $term ) {
				$dynamic_options[ $term->term_id ] = $term->name;
			}
		}
		return $dynamic_options;
	}
	/**
	 * Get team members by category.
	 *
	 * @since 1.0.0
	 */
	public static function wpmozo_get_post_categories() {
		$terms = get_terms( array( 'taxonomy'   => 'category', 'hide_empty' => false, ) );
		$dynamic_options = array();
		if ( ! empty( $terms ) && ! is_wp_error( $terms ) ) {
			foreach ( $terms as $term ) {
				$dynamic_options[ $term->term_id ] = $term->name;
			}
		}
		return $dynamic_options;
	}
	/**
	 * Post types Options
	 *
	 * @since  1.0.0
	 * @return array
	 */
	public static function wpmozo_ae_get_post_types() {
		$post_types = get_post_types(
			array(
				'public' => true,
			),
			'objects'
		);
		$post_types = wp_list_pluck( $post_types, 'label', 'name' );

		// array_flip(): array_diff_key() compares keys, and these names are the keys to drop.
		return array_diff_key( $post_types, array_flip( array( 'elementor_library', 'attachment' ) ) );
	}

	/**
	 * Function to get a Elementor templates as options.
	 *
	 * @since    1.0.0
	 */
	public static function wpmozo_ae_get_elementor_templates_as_options() {
		$templates        = Plugin::$instance->templates_manager->get_source( 'local' )->get_items();
		$template_options = array();
		// Add the "Select Template" option with an empty value as the first item.
		$template_options[0] = esc_html__( 'Select Template', 'wpmozo-addons-lite-for-elementor' );
		foreach ( $templates as $template ) {
			// Use the template's ID as the key and the title as the value.
			$template_options[ $template['template_id'] ] = $template['title'];
		}
		return $template_options;
	}

	/**
	 * Function to validate a givin layout.
	 *
	 * @since    1.1.1
	 */
	public static function wpmozo_ae_validate_layout( $layout, $layouts = array() ) {
		if ( in_array( $layout, $layouts, true ) ) {
			return sanitize_file_name( $layout );
		}
		return sanitize_file_name( $layouts[0] );
	}

	/**
	 * Render a saved Elementor template for display inside a widget, escaped.
	 *
	 * Only a published Elementor library template (or a private one the visitor
	 * may read) is rendered, so a saved ID can never show another post. The HTML
	 * Elementor returns is filtered with wp_kses(); inline <style> blocks are kept,
	 * with every "<" removed so they cannot close the element.
	 *
	 * @since 1.9.1
	 *
	 * @param mixed $template_id Template post ID from the widget settings.
	 * @return string Safe HTML, or an empty string.
	 */
	public static function wpmozo_ae_get_elementor_template_html( $template_id ) {
		$template_id = absint( $template_id );
		$template    = $template_id ? get_post( $template_id ) : null;

		if (
			! $template ||
			'elementor_library' !== $template->post_type ||
			post_password_required( $template ) ||
			! (
				'publish' === $template->post_status ||
				( 'private' === $template->post_status && current_user_can( 'read_post', $template->ID ) )
			)
		) {
			return '';
		}

		$html = Plugin::instance()->frontend->get_builder_content_for_display( $template->ID, true );
		if ( ! is_string( $html ) || '' === $html ) {
			return '';
		}

		// Take inline styles out before filtering: wp_kses() would turn the ">" of CSS selectors
		// into "&gt;". They are printed in front of the filtered markup, never put back in place,
		// so a <style> found inside an attribute value cannot end up inside that attribute again.
		$styles = '';
		$html   = preg_replace_callback(
			'#<style\b([^>]*)>(.*?)</style>#is',
			function ( $matches ) use ( &$styles ) {
				$attributes = preg_match( '/\bid=(["\'])([A-Za-z0-9_-]+)\1/', $matches[1], $id ) ? ' id="' . $id[2] . '"' : '';
				$styles    .= '<style' . $attributes . '>' . str_replace( '<', '', $matches[2] ) . '</style>';
				return '';
			},
			$html
		);

		return $styles . wp_kses( $html, self::wpmozo_ae_get_allowed_template_html() );
	}

	/**
	 * HTML allowed in an Elementor template shown inside a widget.
	 *
	 * Post HTML, plus the SVG, iframe, video, form and link markup that Elementor
	 * widgets print. <script> is not allowed.
	 *
	 * @since 1.9.1
	 *
	 * @return array
	 */
	public static function wpmozo_ae_get_allowed_template_html() {
		static $allowed = null;

		if ( null !== $allowed ) {
			return $allowed;
		}

		$svg_presentation = array(
			'class'           => true,
			'fill'            => true,
			'fill-rule'       => true,
			'clip-rule'       => true,
			'stroke'          => true,
			'stroke-width'    => true,
			'stroke-linecap'  => true,
			'stroke-linejoin' => true,
			'transform'       => true,
			'style'           => true,
		);
		$form_field = array(
			'type'        => true,
			'name'        => true,
			'value'       => true,
			'placeholder' => true,
			'required'    => true,
			'checked'     => true,
			'selected'    => true,
			'disabled'    => true,
			'multiple'    => true,
			'min'         => true,
			'max'         => true,
			'step'        => true,
			'pattern'     => true,
			'size'        => true,
			'rows'        => true,
			'cols'        => true,
			'for'         => true,
			'aria-label'  => true,
			'aria-required' => true,
		);

		$extra = array(
			'svg'      => array(
				'xmlns'       => true,
				'viewbox'     => true,
				'width'       => true,
				'height'      => true,
				'aria-hidden' => true,
				'focusable'   => true,
				'role'        => true,
			) + $svg_presentation,
			'g'        => $svg_presentation,
			'path'     => array( 'd' => true ) + $svg_presentation,
			'circle'   => array( 'cx' => true, 'cy' => true, 'r' => true ) + $svg_presentation,
			'ellipse'  => array( 'cx' => true, 'cy' => true, 'rx' => true, 'ry' => true ) + $svg_presentation,
			'rect'     => array( 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'ry' => true ) + $svg_presentation,
			'line'     => array( 'x1' => true, 'y1' => true, 'x2' => true, 'y2' => true ) + $svg_presentation,
			'polygon'  => array( 'points' => true ) + $svg_presentation,
			'polyline' => array( 'points' => true ) + $svg_presentation,
			'use'      => array( 'href' => true, 'xlink:href' => true ),
			'defs'     => array(),
			'title'    => array(),
			'iframe'   => array(
				'src'             => true,
				'title'           => true,
				'width'           => true,
				'height'          => true,
				'frameborder'     => true,
				'allow'           => true,
				'allowfullscreen' => true,
				'loading'         => true,
				'referrerpolicy'  => true,
				'sandbox'         => true,
				'class'           => true,
				'style'           => true,
			),
			'video'    => array( 'src' => true, 'poster' => true, 'controls' => true, 'autoplay' => true, 'loop' => true, 'muted' => true, 'playsinline' => true, 'preload' => true, 'width' => true, 'height' => true, 'class' => true ),
			'source'   => array( 'src' => true, 'type' => true ),
			'form'     => array( 'action' => true, 'method' => true, 'name' => true, 'class' => true, 'id' => true, 'novalidate' => true ),
			'input'    => $form_field + array( 'class' => true, 'id' => true ),
			'select'   => $form_field + array( 'class' => true, 'id' => true ),
			'option'   => $form_field,
			'textarea' => $form_field + array( 'class' => true, 'id' => true ),
			'button'   => $form_field + array( 'class' => true, 'id' => true ),
			'link'     => array( 'rel' => true, 'href' => true, 'id' => true, 'media' => true, 'type' => true ),
			'img'      => array( 'decoding' => true, 'loading' => true, 'fetchpriority' => true, 'sizes' => true, 'srcset' => true ),
			// The Flip Box widget stores its direction in this attribute.
			'div'      => array( 'flip-direction' => true ),
		);

		$allowed = wp_kses_allowed_html( 'post' );
		foreach ( $extra as $tag => $attributes ) {
			$allowed[ $tag ] = isset( $allowed[ $tag ] ) ? array_merge( $allowed[ $tag ], $attributes ) : $attributes;
		}

		// Elementor stores widget settings in data-* attributes; keep them on every tag.
		foreach ( $allowed as $tag => $attributes ) {
			if ( is_array( $attributes ) ) {
				$allowed[ $tag ]['data-*'] = true;
			}
		}

		return $allowed;
	}

	/**
	 * Function to get testimonial categories.
	 *
	 * @since    1.3.0
	 */
	public static function wpmozo_ae_get_testimonial_categories() {
	    $terms = get_terms( array( 
	        'taxonomy' =>'wpmozo-ae-testimonial-category',
	        'hide_empty' => false,
	    ) );
	    $dynamic_options = array();
	    if ( !empty( $terms ) && !is_wp_error( $terms ) ) {
	        foreach ( $terms as $term ) {
	            $dynamic_options[ $term->term_id ] = $term->name;
	        }
	    }
	    return $dynamic_options;
	}

	/**
	 * Function to get team member categories.
	 *
	 * Replaces the global function the Team Slider controls file declared,
	 * which was redeclared (a fatal error) when its controls were built twice.
	 *
	 * @since    1.9.1
	 */
	public static function wpmozo_ae_get_team_member_categories() {
		$terms = get_terms(
			array(
				'taxonomy'   => 'wpmozo-ae-team-member-category',
				'hide_empty' => false,
			)
		);
		$dynamic_options = array();
		if ( ! empty( $terms ) && ! is_wp_error( $terms ) ) {
			foreach ( $terms as $term ) {
				$dynamic_options[ $term->term_id ] = $term->name;
			}
		}
		return $dynamic_options;
	}

	/**
	 * Check if given heading size is valid.
	 *
	 * @since    1.1.1
	 */
	public static function wpmozo_ae_validate_heading_level($tag) {
		$valid_tags = array('h1', 'h2', 'h3', 'h4', 'h5', 'h6' );
	    if ( in_array( $tag, $valid_tags, true ) ) {
			return esc_html( $tag );
		}
		return esc_html( 'h5' );
	}

	/**
	 * Check if given heading size is valid.
	 *
	 * @since    1.4.0
	 */
	public static function wpmozo_ae_validate_select2( $variable, $allowedValues = array() ) {
	    // Check if the variable is a string
	    if ( is_string( $variable ) ) {
	        return in_array( $variable, $allowedValues, true ) ? $variable : false; // Strict comparison
	    }

	    // Check if the variable is an array
	    if ( is_array( $variable ) ) {
	        // Ensure every value in the array is allowed
	        foreach ( $variable as $value ) {
	            if ( !in_array( $value, $allowedValues, true ) ) {
	                return false;
	            }
	        }
	        return $variable;
	    }

	    // If the variable is neither a string nor an array, it's invalid
	    return false;
	}
	/**
	 * Get CSS aspect ratio from an image URL.
	 *
	 * @since    1.4.0
	 * @param string $image_url Image URL.
	 * @return string|false Aspect ratio string (e.g., "16 / 9") or false on failure.
	 */
	public static function wpmozo_get_image_aspect_ratio( $image_id ) {
		$image = wp_get_attachment_image_src( $image_id, 'full' );
		if ( ! $image ) {
			return false;
		}

		$width  = (int) $image[1];
		$height = (int) $image[2];

		if ( $width === 0 || $height === 0 ) {
			return false;
		}

		// Get GCD (Greatest Common Divisor).
		$gcd = function( $a, $b ) use ( &$gcd ) {
			return $b === 0 ? $a : $gcd( $b, $a % $b );
		};

		$divisor = $gcd( $width, $height );

		$w = $width / $divisor;
		$h = $height / $divisor;

		// Example: "1920 / 1279"
		return sprintf( '%d / %d', $w, $h );
	}
	/**
	 * Retrieve SVG file contents from URL.
	 *
	 * @param string $svg_file SVG file URL.
	 * @return string
	 */
	
		public static function wpmozo_get_svg_content( $svg_file ) {
		if ( empty( $svg_file ) ) {
			return '';
		}
		if ( strpos( $svg_file, '.svg' ) === false ) {
			return '';
		}
		// Only http(s) URLs. wp_safe_remote_get() refuses private and loopback addresses
		// (other than this site's own host), so the widget URL cannot reach internal services.
		if ( ! in_array( wp_parse_url( $svg_file, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) ) {
			return '';
		}
		$response = wp_safe_remote_get(
			$svg_file,
			array(
				'timeout'     => 5,
				'redirection' => 3,
				'sslverify'   => true,
			)
		);

		// Request fail?
		if ( is_wp_error( $response ) ) {
			return false;
		}

		// HTTP status check.
		$status_code = wp_remote_retrieve_response_code( $response );
		if ( 200 !== $status_code ) {
			return false;
		}

		// Body retrieve.
		$content = wp_remote_retrieve_body( $response );

		if ( empty( $content ) ) {
			return false;
		}

		return $content;
	}

	/**
	 * Make an Elementor element ID safe to print in a CSS selector.
	 *
	 * Elementor stores element IDs as sent by the editor, so an ID may contain
	 * characters such as braces that would end the selector inside a <style>
	 * block. Elementor's own IDs are short hex strings, so they are unchanged.
	 *
	 * @since 1.9.1
	 * @param string $id Element ID.
	 * @return string ID with only letters, digits, underscores and hyphens.
	 */
	public static function wpmozo_ae_css_safe_id( $id ) {
		return preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $id );
	}
}