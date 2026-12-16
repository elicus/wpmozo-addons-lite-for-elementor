<?php
/**
 * @author      Elicus <hello@elicus.com>
 * @link        https://www.elicus.com/
 * @copyright   2026 Elicus Technologies Private Limited
 * @version     1.0.2
 */

// if this file is called directly, abort.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

use \Elementor\Widget_Base;
use \Elementor\Icons_Manager;
use \Elementor\Controls_Manager;

if ( ! class_exists( 'WPMOZO_AE_Lottie' ) ) {
	class WPMOZO_AE_Lottie extends Widget_Base {

		/**
		 * Get widget name.
		 *
		 * Retrieve widget name.
		 *
		 * @since 1.2.0
		 * @access public
		 *
		 * @return string Widget name.
		 */
		public function get_name() {
			return 'wpmozo_ae_lottie';
		}

		/**
		 * Get widget title.
		 *
		 * Retrieve widget title.
		 *
		 * @since 1.2.0
		 * @access public
		 *
		 * @return string Widget title.
		 */
		public function get_title() {
			return esc_html__( 'Lottie', 'wpmozo-addons-lite-for-elementor' );
		}

		/**
		 * Get widget keyword list.
		 *
		 * Retrieve widget keywords.
		 *
		 * @since 1.4.0
		 * @access public
		 *
		 * @return array Widget keywords.
		 */
		public function get_keywords() {
			return array( 'wpmz lottie','wpmozo lottie' );
		}

		/**
		 * Get widget icon.
		 *
		 * Retrieve widget icon.
		 *
		 * @since 1.2.0
		 * @access public
		 *
		 * @return string Widget icon.
		 */
		public function get_icon() {
			return 'wpmozo-ae-icon-lottie wpmozo-ae-brandicon';
		}

		/**
		 * Get widget categories.
		 *
		 * Retrieve the list of categories the widget belongs to.
		 *
		 * @since 1.2.0
		 * @access public
		 *
		 * @return array Widget categories.
		 */
		public function get_categories() {
			return array( 'wpmozo' );
		}

		/**
		 * Get script dependencies.
		 *
		 * Retrieve the list of script dependencies the element requires.
		 *
		 * @since 1.2.0
		 * @access public
		 *
		 * @return array Element scripts dependencies.
		 */
		public function get_script_depends() {
			wp_register_script( 'wpmozo-ae-lottie-script', plugins_url( 'assets/js/script.min.js', __FILE__ ), array( 'jquery' ), WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION, true );

			return array( 'wpmozo-ae-lottie', 'wpmozo-ae-lottie-script' );
		}

		/**
		 * Register widget controls.
		 *
		 * Adds different input fields to allow the user to change and customize the widget settings.
		 *
		 * @since 1.2.0
		 * @access protected
		 */
		protected function register_controls() {
			// Seprate file containing all the code for registering controls.
			require plugin_dir_path( dirname( __FILE__ ) ) . 'lottie/assets/controls/controls.php';
		}

		/**
		 * The animation JSON URL to load, limited to files from this site.
		 *
		 * The player runs expressions found in the JSON, so a URL on another host is not
		 * loaded. A Media Library file is resolved from its attachment ID. Other hosts (for
		 * example a media CDN) can be allowed with the wpmozo_ae_lottie_allowed_hosts filter.
		 *
		 * @since 1.9.1
		 *
		 * @param array $media Media control value.
		 * @return string URL, or an empty string.
		 */
		protected function get_animation_url( $media ) {
			if ( ! is_array( $media ) ) {
				return '';
			}
			if ( ! empty( $media['id'] ) && is_numeric( $media['id'] ) ) {
				$attachment_url = wp_get_attachment_url( absint( $media['id'] ) );
				if ( $attachment_url ) {
					return $attachment_url;
				}
			}
			$url = isset( $media['url'] ) ? (string) $media['url'] : '';
			if ( '' === $url ) {
				return '';
			}
			$host = wp_parse_url( $url, PHP_URL_HOST );
			if ( ! $host ) {
				// A path on this site.
				return 0 === strpos( $url, '/' ) && 0 !== strpos( $url, '//' ) ? $url : '';
			}
			if ( ! in_array( wp_parse_url( $url, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) ) {
				return '';
			}
			$uploads       = wp_get_upload_dir();
			$allowed_hosts = array_filter(
				array(
					wp_parse_url( home_url(), PHP_URL_HOST ),
					wp_parse_url( site_url(), PHP_URL_HOST ),
					wp_parse_url( $uploads['baseurl'], PHP_URL_HOST ),
				)
			);
			$allowed_hosts = array_map( 'strtolower', (array) apply_filters( 'wpmozo_ae_lottie_allowed_hosts', $allowed_hosts ) );

			return in_array( strtolower( $host ), $allowed_hosts, true ) ? $url : '';
		}

		/**
		 * Render widget output on the frontend.
		 *
		 * Written in PHP and used to generate the final HTML.
		 * ( 
		 *
		 * @since 1.2.0
		 * @access protected
		 */
		protected function render() {

			$settings 			= $this->get_settings_for_display();
			$url				= $this->get_animation_url( $settings['url'] ?? array() );
			$animation_trigger 	= $settings['animation_trigger'];
			$direction			= $settings['direction'];
			$loop				= $settings['loop'];
			$speed				= $settings['speed'];
			$data_loop 			=  'yes' === $loop ? 'true' : 'false';
			$order_class        = 'elementor-element-' . wpmozo_addons_lite_for_elementor()::$public_instance->wpmozo_ae_css_safe_id( $this->get_id() );
			$this->add_render_attribute( 'wpmozo_lottie_params', 
				array(
					'class'                  => 'wpmozo_lottie_params '.$order_class,
					'data-url'               => $url,
					'data-animation-trigger' => $animation_trigger,
					'data-direction'         => $direction,
					'data-loop'              => $data_loop,
					'data-speed'             => $speed[ 'size' ],
					'data-order-class'       => $order_class,
				)
			);
			if('' != $url){
				?>
				<div class="wpmozo_lottie_wrapper">
					<div <?php $this->print_render_attribute_string( 'wpmozo_lottie_params' ); ?>>
					</div>
				</div>
				<?php
			} elseif ( ! empty( $settings['url']['url'] ) && $this->is_editor_view() ) {
				// Shown only in the Elementor editor: visitors see nothing, as before.
				?>
				<div class="wpmozo_lottie_notice" role="alert" style="padding:12px 16px;border-left:4px solid #f0b849;background:#fcf9e8;color:#1e1e1e;font-size:13px;line-height:1.5;">
					<?php
					echo esc_html(
						sprintf(
							/* translators: %s: filter name. */
							__( 'This Lottie file is not shown because it is hosted on another site. Upload the JSON file to the Media Library, or allow its host with the %s filter.', 'wpmozo-addons-lite-for-elementor' ),
							'wpmozo_ae_lottie_allowed_hosts'
						)
					);
					?>
				</div>
				<?php
			}
		}

		/**
		 * Whether the widget is rendered in the Elementor editor or its preview.
		 *
		 * @since 1.9.1
		 * @access protected
		 * @return bool
		 */
		protected function is_editor_view() {
			$plugin = \Elementor\Plugin::$instance;

			return ( isset( $plugin->editor ) && $plugin->editor->is_edit_mode() )
				|| ( isset( $plugin->preview ) && $plugin->preview->is_preview_mode() );
		}
	}
}