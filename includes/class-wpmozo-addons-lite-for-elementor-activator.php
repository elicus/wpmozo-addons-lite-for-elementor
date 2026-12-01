<?php
/**
 * Fired during plugin activation.
 *
 * This class defines all code necessary to run during the plugin's activation.
 *
 * @since      1.0.0
 * @author     Elicus <hello@elicus.com>
 */

// If this file is called directly, abort.
if ( ! defined( 'ABSPATH' ) ) {
	die;
}

if ( ! class_exists( 'WPMOZO_Addons_Lite_For_Elementor_Activator' ) ) {
	class WPMOZO_Addons_Lite_For_Elementor_Activator {

		/**
		 * Runs when plugin is activated
		 *
		 * @access public
		 * @return void
		 */
		public static function activate() {
			add_option( 'wpmozo_addons_lite_for_elementor_activated', 'yes' );

			// Store the first activation time once (review notice timer).
			// See docs/features/review-notice.md.
			require_once plugin_dir_path( dirname( __FILE__ ) ) . 'admin/class-wpmozo-addons-lite-for-elementor-review-notice.php';
			WPMOZO_Addons_Lite_For_Elementor_Review_Notice::maybe_store_activation_time();
		}
	}
}
