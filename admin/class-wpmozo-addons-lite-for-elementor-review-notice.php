<?php
/**
 * Review request and email opt-in admin notice.
 *
 * Feature documentation: docs/features/review-notice.md
 * Read it before changing option names, AJAX actions, the screen list,
 * the subscription request or the dismissal rules in this file.
 *
 * @package    WPMozo_Addons_Lite_For_Elementor
 * @since      1.9.1
 * @author     Elicus <hello@elicus.com>
 */

// If this file is called directly, abort.
if ( ! defined( 'ABSPATH' ) ) {
	die;
}

if ( ! class_exists( 'WPMOZO_Addons_Lite_For_Elementor_Review_Notice' ) ) {

	/**
	 * Shows one dismissible notice that asks administrators for a WordPress.org
	 * review and offers an optional email subscription.
	 *
	 * @since 1.9.1
	 */
	class WPMOZO_Addons_Lite_For_Elementor_Review_Notice {

		/**
		 * Option holding the Unix time of the first activation. Written once.
		 *
		 * @since 1.9.1
		 */
		const ACTIVATED_AT_OPTION = 'wpmozo_addons_lite_for_elementor_activated_at';

		/**
		 * Option holding the notice state (snoozed_until, dismissed, subscribed_at).
		 *
		 * @since 1.9.1
		 */
		const STATE_OPTION = 'wpmozo_addons_lite_for_elementor_review_notice';

		/**
		 * Nonce action shared by both AJAX actions.
		 *
		 * @since 1.9.1
		 */
		const NONCE_ACTION = 'wpmozo_ae_lite_review_notice';

		/**
		 * AJAX action for Maybe later, I already did, Don't ask again and the close button.
		 *
		 * @since 1.9.1
		 */
		const DISMISS_ACTION = 'wpmozo_ae_lite_review_notice_dismiss';

		/**
		 * AJAX action for Send me tips.
		 *
		 * @since 1.9.1
		 */
		const SUBSCRIBE_ACTION = 'wpmozo_ae_lite_review_notice_subscribe';

		/**
		 * Script handle, notice element ID and block editor notice ID.
		 *
		 * @since 1.9.1
		 */
		const HANDLE    = 'wpmozo-ae-lite-review-notice';
		const NOTICE_ID = 'wpmozo-ae-lite-review-notice';

		/**
		 * Value sent as "plugin" in the subscription request.
		 *
		 * @since 1.9.1
		 */
		const PLUGIN_SLUG = 'wpmozo-addons-lite-for-elementor';

		/**
		 * WordPress.org review form.
		 *
		 * @since 1.9.1
		 */
		const REVIEW_URL = 'https://wordpress.org/support/plugin/wpmozo-addons-lite-for-elementor/reviews/#new-post';

		/**
		 * Subscription endpoint (contract in docs/features/review-notice.md).
		 *
		 * @since 1.9.1
		 */
		const SUBSCRIBE_URL = 'https://wpmozo.com/wp-json/wpmozo/v1/subscribe';

		/**
		 * Timing and request settings.
		 *
		 * @since 1.9.1
		 */
		const SHOW_AFTER      = 604800;  // 7 days.
		const SNOOZE_FOR      = 2592000; // 30 days.
		const REQUEST_TIMEOUT = 15;

		/**
		 * Display decision for the current request: '', 'classic' or 'block-editor'.
		 *
		 * @since 1.9.1
		 * @var string|null
		 */
		private $context = null;

		/**
		 * Screen IDs where the notice may appear.
		 *
		 * Plugins screen, the Lite settings page, and the list screens
		 * (edit.php) of the Team Member and Testimonial post types.
		 *
		 * Excluded on purpose: the post types' Add New (post-new.php) and Edit
		 * (post.php) screens, which share the IDs 'wpmozoae-team-member' and
		 * 'wpmozoae-testimonial', and their category screens. None of the
		 * listed screens uses the block editor; the block editor path below
		 * is kept for compatibility (see the feature documentation).
		 *
		 * @since 1.9.1
		 * @return string[]
		 */
		public static function screen_ids() {
			return array(
				'plugins',
				'toplevel_page_wpmozo-addons-for-elementor',
				'edit-wpmozoae-team-member',
				'edit-wpmozoae-testimonial',
			);
		}

		/**
		 * Stores the activation time once and returns the stored value.
		 *
		 * Called by the activator and, as a fallback, on the first eligible
		 * admin visit. The INSERT below is a single atomic statement: on an
		 * existing row the ON DUPLICATE KEY clause changes nothing, so the first
		 * stored value is never overwritten, even by concurrent requests or with
		 * a stale object cache. add_option() is not used because its upsert can
		 * overwrite an existing value.
		 *
		 * @since 1.9.1
		 * @return int Stored Unix time, or 0 if it is missing or invalid.
		 */
		public static function maybe_store_activation_time() {
			global $wpdb;

			$stored = get_option( self::ACTIVATED_AT_OPTION, false );
			if ( false !== $stored ) {
				return self::to_timestamp( $stored );
			}

			$now      = (string) time();
			$autoload = function_exists( 'wp_determine_option_autoload_value' )
				? wp_determine_option_autoload_value( self::ACTIVATED_AT_OPTION, $now, $now, false )
				: 'no';

			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Atomic write-once insert; the option caches are cleared right below.
			$wpdb->query(
				$wpdb->prepare(
					"INSERT INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, %s, %s) ON DUPLICATE KEY UPDATE option_name = option_name",
					self::ACTIVATED_AT_OPTION,
					$now,
					$autoload
				)
			);

			self::flush_option_cache( self::ACTIVATED_AT_OPTION );

			return self::to_timestamp( get_option( self::ACTIVATED_AT_OPTION, false ) );
		}

		/**
		 * Clears the cached value and the "missing" marker of an option.
		 *
		 * @since 1.9.1
		 * @param string $option Option name.
		 * @return void
		 */
		private static function flush_option_cache( $option ) {
			$notoptions = wp_cache_get( 'notoptions', 'options' );
			if ( is_array( $notoptions ) && isset( $notoptions[ $option ] ) ) {
				unset( $notoptions[ $option ] );
				wp_cache_set( 'notoptions', $notoptions, 'options' );
			}
			wp_cache_delete( $option, 'options' );
		}

		/**
		 * Converts a stored value to a positive Unix time.
		 *
		 * @since 1.9.1
		 * @param mixed $value Stored value.
		 * @return int Positive Unix time, or 0 when the value is not valid.
		 */
		private static function to_timestamp( $value ) {
			if ( is_int( $value ) ) {
				return $value > 0 ? $value : 0;
			}
			if ( is_string( $value ) && preg_match( '/^[0-9]{1,12}$/', $value ) ) {
				$time = (int) $value;
				return $time > 0 ? $time : 0;
			}
			return 0;
		}

		/**
		 * Allowed values of the "dismissed" state field ('' means still open).
		 *
		 * @since 1.9.1
		 * @return string[]
		 */
		private static function dismissed_values() {
			return array( 'done', 'never', 'later' );
		}

		/**
		 * Returns the stored notice state, normalised.
		 *
		 * @since 1.9.1
		 * @return array { snoozed_until: int, dismissed: string, subscribed_at: int }
		 */
		public static function get_state() {
			return self::normalize_state( get_option( self::STATE_OPTION, null ) );
		}

		/**
		 * Normalises a stored state value.
		 *
		 * A missing option means a fresh state. A stored value that is not an
		 * array, or an unknown "dismissed" value, is treated as permanently
		 * dismissed so that damaged data never shows the notice more often.
		 *
		 * @since 1.9.1
		 * @param mixed $stored Value returned by get_option().
		 * @return array
		 */
		public static function normalize_state( $stored ) {
			$state = array(
				'snoozed_until' => 0,
				'dismissed'     => '',
				'subscribed_at' => 0,
			);

			if ( null === $stored ) {
				return $state;
			}
			if ( ! is_array( $stored ) ) {
				$state['dismissed'] = 'never';
				return $state;
			}

			if ( isset( $stored['snoozed_until'] ) ) {
				$state['snoozed_until'] = self::to_timestamp( $stored['snoozed_until'] );
			}
			if ( isset( $stored['subscribed_at'] ) ) {
				$state['subscribed_at'] = self::to_timestamp( $stored['subscribed_at'] );
			}
			if ( isset( $stored['dismissed'] ) && '' !== $stored['dismissed'] ) {
				$state['dismissed'] = in_array( $stored['dismissed'], self::dismissed_values(), true ) ? $stored['dismissed'] : 'never';
			}

			return $state;
		}

		/**
		 * Saves the notice state (not autoloaded).
		 *
		 * @since 1.9.1
		 * @param array $state Normalised state.
		 * @return void
		 */
		private static function save_state( $state ) {
			update_option( self::STATE_OPTION, $state, false );
		}

		/**
		 * Applies a dismissal choice to a state.
		 *
		 * "later" is used by both Maybe later and the close button:
		 * first use snoozes for 30 days; a use after the notice has come back
		 * dismisses it permanently; a use while still snoozed (for example from
		 * an older open tab) changes nothing.
		 *
		 * @since 1.9.1
		 * @param array  $state  Normalised state.
		 * @param string $choice 'later', 'done' or 'never'.
		 * @param int    $now    Current Unix time.
		 * @return array New state.
		 */
		public static function apply_choice( $state, $choice, $now ) {
			if ( '' !== $state['dismissed'] ) {
				return $state;
			}

			if ( 'done' === $choice || 'never' === $choice ) {
				$state['dismissed'] = $choice;
				return $state;
			}

			if ( 'later' === $choice ) {
				if ( 0 === $state['snoozed_until'] ) {
					$state['snoozed_until'] = $now + self::SNOOZE_FOR;
				} elseif ( $now >= $state['snoozed_until'] ) {
					$state['dismissed'] = 'later';
				}
			}

			return $state;
		}

		/**
		 * Returns how the notice should be shown on the current screen.
		 *
		 * @since 1.9.1
		 * @return string '' (not shown), 'classic' or 'block-editor'.
		 */
		public function get_display_context() {
			if ( null !== $this->context ) {
				return $this->context;
			}

			$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
			if ( ! $screen ) {
				return '';
			}

			$this->context = '';

			if ( ! current_user_can( 'manage_options' ) ) {
				return '';
			}
			if ( ! in_array( $screen->id, self::screen_ids(), true ) ) {
				return '';
			}

			$mode = ( method_exists( $screen, 'is_block_editor' ) && $screen->is_block_editor() ) ? 'block-editor' : 'classic';

			// Stores the time on the first eligible visit when activation did not.
			$activated_at = self::maybe_store_activation_time();
			if ( $activated_at <= 0 ) {
				return '';
			}

			$now = time();
			if ( $now < $activated_at + self::SHOW_AFTER ) {
				return '';
			}

			$state = self::get_state();
			if ( '' !== $state['dismissed'] || $now < $state['snoozed_until'] ) {
				return '';
			}

			$this->context = $mode;
			return $this->context;
		}

		/**
		 * Loads the stylesheet and script on screens where the notice is shown.
		 *
		 * @since 1.9.1
		 * @return void
		 */
		public function enqueue_assets() {
			$mode = $this->get_display_context();
			if ( '' === $mode ) {
				return;
			}

			// Layout only; colours, buttons, links and the spinner come from core.
			wp_enqueue_style(
				self::HANDLE,
				WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_DIR_URL . 'admin/assets/css/review-notice.css',
				array(),
				WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION
			);

			$dependencies = array( 'jquery' );
			if ( 'block-editor' === $mode ) {
				$dependencies = array( 'jquery', 'wp-data', 'wp-notices', 'wp-dom-ready' );
			}

			wp_enqueue_script(
				self::HANDLE,
				WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_DIR_URL . 'admin/assets/js/review-notice.js',
				$dependencies,
				WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION,
				true
			);

			// The notice HTML is not passed here: wp_localize_script() decodes
			// HTML entities, which would undo the escaping. See render_notice().
			wp_localize_script(
				self::HANDLE,
				'wpmozoAeLiteReviewNotice',
				array(
					'ajaxUrl'             => admin_url( 'admin-ajax.php' ),
					'nonce'               => wp_create_nonce( self::NONCE_ACTION ),
					'dismissAction'       => self::DISMISS_ACTION,
					'subscribeAction'     => self::SUBSCRIBE_ACTION,
					'mode'                => $mode,
					'noticeId'            => self::NOTICE_ID,
					'templateId'          => self::NOTICE_ID . '-template',
					// WordPress before 5.9 never calls a notice's onDismiss.
					'legacyEditorDismiss' => ( 'block-editor' === $mode && version_compare( get_bloginfo( 'version' ), '5.9', '<' ) ) ? '1' : '0',
					'i18n'                => array(
						'done'         => __( 'Done. Check your inbox.', 'wpmozo-addons-lite-for-elementor' ),
						'invalidEmail' => __( 'Please enter a valid email address.', 'wpmozo-addons-lite-for-elementor' ),
						'error'        => __( 'Something went wrong. Please try again.', 'wpmozo-addons-lite-for-elementor' ),
					),
				)
			);
		}

		/**
		 * Prints the notice.
		 *
		 * Classic screens get a standard admin notice. Block editor screens,
		 * where core hides admin notices, get the same body inside an inert
		 * text/html script element; review-notice.js shows it through the
		 * editor's core/notices store.
		 *
		 * @since 1.9.1
		 * @return void
		 */
		public function render_notice() {
			$mode = $this->get_display_context();
			if ( '' === $mode ) {
				return;
			}

			$body = $this->get_notice_body_html();

			if ( 'block-editor' === $mode ) {
				// Every dynamic value is escaped, so the body cannot close the element early.
				if ( false !== stripos( $body, '</script' ) ) {
					return;
				}
				printf(
					'<script type="text/html" id="%1$s">%2$s</script>',
					esc_attr( self::NOTICE_ID . '-template' ),
					$body // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Built from escaped parts in get_notice_body_html().
				);
				return;
			}

			printf(
				'<div id="%1$s" class="notice notice-info is-dismissible">%2$s</div>',
				esc_attr( self::NOTICE_ID ),
				$body // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Built from escaped parts in get_notice_body_html().
			);
		}

		/**
		 * Builds the notice body shared by classic and block editor screens.
		 *
		 * Layout (styled by admin/assets/css/review-notice.css):
		 * - review sentence;
		 * - one row: Leave a review (primary button), then Maybe later,
		 *   I already did and Don't ask again (buttons styled as text links);
		 * - email question;
		 * - one row: email field, Send me tips, spinner, small print;
		 * - status message.
		 * Rows wrap on narrow screens.
		 *
		 * It must not contain the classes "notice" or "is-dismissible", or a
		 * close button: the containers add those.
		 *
		 * @since 1.9.1
		 * @return string Escaped HTML.
		 */
		private function get_notice_body_html() {
			$state     = self::get_state();
			$label_id  = self::NOTICE_ID . '-subscribe-label';
			$desc_id   = self::NOTICE_ID . '-subscribe-description';
			$status_id = self::NOTICE_ID . '-subscribe-status';

			$html  = '<div class="wpmozo-ae-lite-review-notice__body">';
			$html .= '<p>' . esc_html__( 'Enjoying WPMozo Addons Lite for Elementor? A review on WordPress.org helps us a lot.', 'wpmozo-addons-lite-for-elementor' ) . '</p>';
			$html .= '<p class="wpmozo-ae-lite-review-notice__actions">';
			$html .= sprintf(
				'<a class="button button-primary" href="%1$s" target="_blank" rel="noopener noreferrer">%2$s</a> ',
				esc_url( self::REVIEW_URL ),
				esc_html__( 'Leave a review', 'wpmozo-addons-lite-for-elementor' )
			);
			$html .= $this->get_choice_button( 'later', esc_html__( 'Maybe later', 'wpmozo-addons-lite-for-elementor' ) );
			$html .= $this->get_choice_button( 'done', esc_html__( 'I already did', 'wpmozo-addons-lite-for-elementor' ) );
			$html .= $this->get_choice_button( 'never', esc_html__( 'Don\'t ask again', 'wpmozo-addons-lite-for-elementor' ) );
			$html .= '</p>';

			if ( 0 === $state['subscribed_at'] ) {
				$html .= '<div class="wpmozo-ae-lite-review-notice__subscribe">';
				$html .= sprintf(
					'<p id="%1$s">%2$s</p>',
					esc_attr( $label_id ),
					esc_html__( 'Want setup tips and release news for WPMozo Addons Lite for Elementor by email?', 'wpmozo-addons-lite-for-elementor' )
				);
				$html .= '<form class="wpmozo-ae-lite-review-notice__form" novalidate>';
				$html .= '<p class="wpmozo-ae-lite-review-notice__fields">';
				$html .= sprintf(
					'<input type="email" name="email" class="regular-text" value="%1$s" required autocomplete="email" aria-labelledby="%2$s" aria-describedby="%3$s %4$s" /> ',
					esc_attr( get_option( 'admin_email', '' ) ),
					esc_attr( $label_id ),
					esc_attr( $desc_id ),
					esc_attr( $status_id )
				);
				$html .= '<button type="submit" class="button">' . esc_html__( 'Send me tips', 'wpmozo-addons-lite-for-elementor' ) . '</button> ';
				$html .= '<span class="spinner" aria-hidden="true"></span> ';
				$html .= sprintf(
					'<span class="description" id="%1$s">%2$s</span>',
					esc_attr( $desc_id ),
					esc_html__( 'One or two emails a month. Unsubscribe any time.', 'wpmozo-addons-lite-for-elementor' )
				);
				$html .= '</p>';
				$html .= '</form>';
				$html .= sprintf(
					'<div class="wpmozo-ae-lite-review-notice__status" id="%1$s" role="status" aria-live="polite" tabindex="-1"></div>',
					esc_attr( $status_id )
				);
				$html .= '</div>';
			}

			$html .= '</div>';

			return $html;
		}

		/**
		 * Builds one dismissal control: a real button styled as a text link
		 * (core "button-link"), because it performs an action, not navigation.
		 *
		 * @since 1.9.1
		 * @param string $choice Dismissal choice sent to the server.
		 * @param string $label  Escaped label.
		 * @return string Escaped HTML.
		 */
		private function get_choice_button( $choice, $label ) {
			return sprintf(
				'<button type="button" class="button-link" data-wpmozo-review-choice="%1$s">%2$s</button> ',
				esc_attr( $choice ),
				$label
			);
		}

		/**
		 * AJAX: Maybe later, I already did, Don't ask again and the close button.
		 *
		 * @since 1.9.1
		 * @return void
		 */
		public function ajax_dismiss() {
			check_ajax_referer( self::NONCE_ACTION );

			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error( array( 'code' => 'forbidden' ), 403 );
			}

			$choice = isset( $_POST['choice'] ) ? sanitize_key( wp_unslash( $_POST['choice'] ) ) : '';
			if ( ! in_array( $choice, array( 'later', 'done', 'never' ), true ) ) {
				wp_send_json_error( array( 'code' => 'invalid_choice' ), 400 );
			}

			self::save_state( self::apply_choice( self::get_state(), $choice, time() ) );

			wp_send_json_success();
		}

		/**
		 * AJAX: Send me tips.
		 *
		 * @since 1.9.1
		 * @return void
		 */
		public function ajax_subscribe() {
			check_ajax_referer( self::NONCE_ACTION );

			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error( array( 'code' => 'forbidden' ), 403 );
			}

			$email = isset( $_POST['email'] ) ? sanitize_email( wp_unslash( $_POST['email'] ) ) : '';
			if ( '' === $email || ! is_email( $email ) ) {
				wp_send_json_error( array( 'code' => 'invalid_email' ), 400 );
			}

			if ( self::get_state()['subscribed_at'] > 0 ) {
				wp_send_json_success();
			}

			if ( ! self::is_successful_response( self::send_subscription( $email ) ) ) {
				wp_send_json_error( array( 'code' => 'request_failed' ), 502 );
			}

			// Re-read after the remote call so a dismissal saved meanwhile is kept.
			self::flush_option_cache( self::STATE_OPTION );
			$state                  = self::get_state();
			$state['subscribed_at'] = time();
			self::save_state( $state );

			wp_send_json_success();
		}

		/**
		 * Builds the subscription payload: exactly these four fields.
		 *
		 * @since 1.9.1
		 * @param string $email Validated email address.
		 * @return array
		 */
		public static function build_payload( $email ) {
			return array(
				'email'          => $email,
				'plugin'         => self::PLUGIN_SLUG,
				'plugin_version' => WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION,
				'site'           => home_url(),
			);
		}

		/**
		 * Sends the subscription request.
		 *
		 * @since 1.9.1
		 * @param string $email Validated email address.
		 * @return array|WP_Error|false Response, WP_Error, or false if the body could not be encoded.
		 */
		private static function send_subscription( $email ) {
			$body = wp_json_encode( self::build_payload( $email ) );
			if ( false === $body ) {
				return false;
			}

			return wp_safe_remote_post(
				self::SUBSCRIBE_URL,
				array(
					'timeout'     => self::REQUEST_TIMEOUT,
					'redirection' => 0,
					'headers'     => array( 'Content-Type' => 'application/json' ),
					'body'        => $body,
					'data_format' => 'body',
				)
			);
		}

		/**
		 * Success means: no error, HTTP 200, a JSON object body, and ok === true.
		 *
		 * @since 1.9.1
		 * @param array|WP_Error|false $response Value from send_subscription().
		 * @return bool
		 */
		public static function is_successful_response( $response ) {
			if ( false === $response || is_wp_error( $response ) ) {
				return false;
			}
			if ( 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
				return false;
			}

			$data = json_decode( wp_remote_retrieve_body( $response ), true );

			return is_array( $data ) && array_key_exists( 'ok', $data ) && true === $data['ok'];
		}
	}
}
