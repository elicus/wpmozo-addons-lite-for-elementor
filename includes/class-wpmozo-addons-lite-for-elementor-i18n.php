<?php
/**
 * Define the internationalization functionality.
 *
 * Loads and defines the internationalization files for this plugin
 * so that it is ready for translation.
 *
 * @since      1.0.0
 * @author     Elicus <hello@elicus.com>
 */

// if this file is called directly, abort.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'WPMOZO_Addons_Lite_For_Elementor_I18n' ) ) {
	class WPMOZO_Addons_Lite_For_Elementor_I18n {

		/*
		 * Translations are loaded by WordPress itself (since WordPress 4.6, for plugins
		 * hosted on WordPress.org), so this class no longer calls load_plugin_textdomain().
		 * It is kept so code that creates it keeps working.
		 */
	}
}
