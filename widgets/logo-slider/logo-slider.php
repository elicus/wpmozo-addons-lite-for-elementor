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

if ( ! class_exists( 'WPMOZO_AE_Logo_Slider' ) ) {
	class WPMOZO_AE_Logo_Slider extends Widget_Base {

		/**
		 * Get widget name.
		 *
		 * Retrieve widget name.
		 *
		 * @since 1.0.0
		 * @access public
		 *
		 * @return string Widget name.
		 */
		public function get_name() {
			return 'wpmozo_ae_logo_slider';
		}

		/**
		 * Get widget title.
		 *
		 * Retrieve widget title.
		 *
		 * @since 1.0.0
		 * @access public
		 *
		 * @return string Widget title.
		 */
		public function get_title() {
			return esc_html__( 'Logo Slider', 'wpmozo-addons-lite-for-elementor' );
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
			return array( 'wpmz logo slider','wpmozo logo slider','wpmz logo carousel','wpmozo logo carousel' );
		}

		/**
		 * Get widget icon.
		 *
		 * Retrieve widget icon.
		 *
		 * @since 1.0.0
		 * @access public
		 *
		 * @return string Widget icon.
		 */
		public function get_icon() {
			return 'wpmozo-ae-icon-logo-slider wpmozo-ae-brandicon';
		}

		/**
		 * Get widget categories.
		 *
		 * Retrieve the list of categories the widget belongs to.
		 *
		 * @since 1.0.0
		 * @access public
		 *
		 * @return array Widget categories.
		 */
		public function get_categories() {
			return array( 'wpmozo' );
		}

		/**
		 * Define Dependencies.
		 *
		 * Define the CSS files required to run the widget.
		 *
		 * @since 1.0.0
		 * @access public
		 *
		 * @return style handle.
		 */
		public function get_style_depends() {
			wp_register_style( 'wpmozo-ae-logo-slider-style', plugins_url( 'assets/css/style.min.css', __FILE__ ), null, WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION );

			return array( 'wpmozo-ae-logo-slider-style', 'wpmozo-ae-swiper-style' );
		}

		/**
		 * Get script dependencies.
		 *
		 * Retrieve the list of script dependencies the element requires.
		 *
		 * @since 1.0.0
		 * @access public
		 *
		 * @return array Element scripts dependencies.
		 */
		public function get_script_depends() {
			wp_register_script( 'wpmozo-ae-logo-slider-script', plugins_url( 'assets/js/script.min.js', __FILE__ ), array( 'jquery', 'wpmozo-ae-swiper' ), WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION, true );

			return array( 'wpmozo-ae-swiper', 'wpmozo-ae-logo-slider-script' );
		}

		/**
		 * Register widget controls.
		 *
		 * Adds different input fields to allow the user to change and customize the widget settings.
		 *
		 * @since 1.0.0
		 * @access protected
		 */
		protected function register_controls() {
			// Seprate file containing all the code for registering controls.
			require plugin_dir_path( dirname( __FILE__ ) ) . 'logo-slider/assets/controls/controls.php';
		}

		/**
		 * Build the Swiper options from the widget settings.
		 *
		 * The options are printed as JSON in a data attribute and read by
		 * assets/js/script.js, so no setting is ever printed as JavaScript.
		 * Every value is checked: numbers become numbers, choices come from a
		 * fixed list and switches become true or false.
		 *
		 * @since 1.9.1
		 * @return array
		 */
		public function wpmozo_ae_get_slider_options() {
			$settings       = $this->get_settings_for_display();
			$slide_effect   = in_array( $settings['slide_effect'], array( 'slide', 'cube', 'coverflow', 'flip' ), true ) ? $settings['slide_effect'] : 'slide';
			$multi_card     = in_array( $slide_effect, array( 'slide', 'coverflow' ), true );
			$autoplay       = 'yes' === $settings['autoplay'];
			$pause_on_hover = 'yes' === $settings['pause_on_hover'];
			$loop           = 'yes' === $settings['slider_loop'];

			$cards_per_view   = $multi_card ? self::wpmozo_ae_number( $settings['cards_per_slide'], 1 ) : 1;
			$space_between    = $multi_card ? intval( $settings['space_between_slides']['size'] ?? 0 ) : 0;
			$slides_per_group = $multi_card ? self::wpmozo_ae_number( $settings['slides_per_group'], 1 ) : 1;

			$slides_per_group_skip = 0;
			if ( $multi_card && $cards_per_view > $slides_per_group && 1 !== $settings['slides_per_group'] ) {
				$slides_per_group_skip = $cards_per_view - $slides_per_group;
			}

			$cards_tablet  = ! empty( $settings['cards_per_slide_tablet'] ) ? self::wpmozo_ae_number( $settings['cards_per_slide_tablet'], $cards_per_view ) : $cards_per_view;
			$cards_mobile  = ! empty( $settings['cards_per_slide_mobile'] ) ? self::wpmozo_ae_number( $settings['cards_per_slide_mobile'], $cards_per_view ) : $cards_per_view;
			$group_tablet  = ! empty( $settings['slides_per_group_tablet'] ) ? self::wpmozo_ae_number( $settings['slides_per_group_tablet'], $slides_per_group ) : $slides_per_group;
			$group_mobile  = ! empty( $settings['slides_per_group_mobile'] ) ? self::wpmozo_ae_number( $settings['slides_per_group_mobile'], $slides_per_group ) : $slides_per_group;
			$space_tablet  = isset( $settings['space_between_slides_tablet']['size'] ) ? intval( $settings['space_between_slides_tablet']['size'] ) : $space_between;
			$space_mobile  = isset( $settings['space_between_slides_mobile']['size'] ) ? intval( $settings['space_between_slides_mobile']['size'] ) : $space_between;

			$dynamic_bullets = 'yes' === $settings['enable_dynamic_dots'] && in_array( $settings['control_dot_style'], array( 'solid_dot', 'transparent_dot', 'square_dot' ), true );

			return array(
				'slidesPerView'      => $cards_per_view,
				'autoplay'           => $autoplay ? array(
					'delay'                => intval( $settings['autoplay_speed'] ),
					'disableOnInteraction' => $pause_on_hover,
				) : false,
				'spaceBetween'       => $space_between,
				'slidesPerGroup'     => $slides_per_group,
				'slidesPerGroupSkip' => $slides_per_group_skip,
				'effect'             => $slide_effect,
				'cubeEffect'         => 'cube' === $slide_effect ? array(
					'shadow'       => false,
					'slideShadows' => false,
				) : false,
				'coverflowEffect'    => 'coverflow' === $slide_effect ? array(
					'rotate'       => intval( $settings['coverflow_rotate']['size'] ?? 0 ),
					'stretch'      => 0,
					'depth'        => intval( $settings['coverflow_depth']['size'] ?? 0 ),
					'modifier'     => 1,
					'slideShadows' => 'yes' === $settings['enable_coverflow_shadow'],
				) : false,
				'speed'              => intval( $settings['slide_transition_duration'] ),
				'pagination'         => 'yes' === $settings['show_control_dot'] ? array(
					'dynamicBullets' => $dynamic_bullets,
					'clickable'      => true,
				) : false,
				'navigation'         => 'yes' === $settings['show_arrow'],
				'grabCursor'         => true,
				'autoHeight'         => 'yes' === $settings['enable_auto_height'],
				'observer'           => true,
				'observeParents'     => true,
				'loop'               => $loop,
				'breakpoints'        => array(
					981 => array(
						'slidesPerView'      => $cards_per_view,
						'spaceBetween'       => $space_between,
						'slidesPerGroup'     => $slides_per_group,
						'slidesPerGroupSkip' => $slides_per_group_skip,
					),
					768 => array(
						'slidesPerView'      => $cards_tablet,
						'spaceBetween'       => $space_tablet,
						'slidesPerGroup'     => $group_tablet,
						'slidesPerGroupSkip' => $slides_per_group_skip,
					),
					0   => array(
						'slidesPerView'      => $cards_mobile,
						'spaceBetween'       => $space_mobile,
						'slidesPerGroup'     => $group_mobile,
						'slidesPerGroupSkip' => $slides_per_group_skip,
					),
				),
				// Not Swiper options: read by assets/js/script.js.
				'wpmozoPauseOnHover' => $autoplay && $pause_on_hover,
				'wpmozoStopAtEnd'    => ! $loop,
			);
		}

		/**
		 * Return a setting as a number (whole or decimal), or the default when it is not numeric.
		 *
		 * @since 1.9.1
		 *
		 * @param mixed     $value   Setting value.
		 * @param int|float $default Default value.
		 * @return int|float
		 */
		private static function wpmozo_ae_number( $value, $default ) {
			if ( ! is_numeric( $value ) ) {
				return $default;
			}
			return 0 + $value;
		}

		/**
		 * Render widget output on the frontend.
		 *
		 * Written in PHP and used to generate the final HTML.
		 * ( 
		 *
		 * @since 1.0.0
		 * @access protected
		 */
		protected function render() {

			$settings = $this->get_settings_for_display();

			$swiper_layout_items     = $settings[ 'logo_list' ];
			$slide_effect            = $settings[ 'slide_effect' ];
			$cards_per_slide         = $settings[ 'cards_per_slide' ];
			$enable_coverflow_shadow = $settings[ 'enable_coverflow_shadow' ];
			$coverflow_rotate        = $settings[ 'coverflow_rotate' ];
			$coverflow_depth         = $settings[ 'coverflow_depth' ];
			$equalize_slides_height  = $settings[ 'equalize_slides_height' ];
			$equal_height            = ( 'equal_height' === $settings[ 'equalize_slides_height' ] ) ? ' equal-height' : '';
			$slider_loop             = $settings[ 'slider_loop' ];
			$autoplay                = $settings[ 'autoplay' ];
			$autoplay_speed          = $settings[ 'autoplay_speed' ];
			$pause_on_hover          = $settings[ 'pause_on_hover' ];
			$show_arrow              = $settings[ 'show_arrow' ];
			$show_arrow_on_hover     = $settings[ 'show_arrow_on_hover' ];
			$show_control_dot        = $settings[ 'show_control_dot' ];
			$control_dot_style       = $settings[ 'control_dot_style' ];
			$order_class             = 'elementor-element-' . wpmozo_addons_lite_for_elementor()::$public_instance->wpmozo_ae_css_safe_id( $this->get_id() );

			$arrows_position         = $settings[ 'arrows_position' ];

			$arrows_position_tablet = isset( $settings[ 'arrows_position_tablet' ] ) && !empty( $settings[ 'arrows_position_tablet' ] ) ? $settings[ 'arrows_position_tablet' ] : $arrows_position;
			$arrows_position_mobile = isset( $settings[ 'arrows_position_mobile' ] ) && !empty( $settings[ 'arrows_position_mobile' ] ) ? $settings[ 'arrows_position_mobile' ] : $arrows_position;

			$this->add_render_attribute( 'wpmozo_ae_swiper_layout_title', 'class', 'wpmozo_ae_swiper_layout_title' );
			$this->add_render_attribute( 'wpmozo_ae_swiper_layout_description', 'class', 'wpmozo_ae_swiper_layout_description' );
			$this->add_render_attribute( 'button_text', 'class', 'wpmozo_ae_button' );
			$this->add_render_attribute( 'button_wrapper', 'class', 'wpmozo_ae_swiper_layout_button_wrapper' );
			$this->add_render_attribute( 'button_wrapper_inner', 'class', 'wpmozo_ae_swiper_layout_button_inner_wrapper' );

			if ( '' !== $swiper_layout_items ) {
				?>
					<div class="wpmozo_swiper_wrapper <?php echo esc_attr( $equal_height ); ?>">
						<div class="wpmozo_swiper_layout wpmozo_swiper_inner_wrap">
							<div class="swiper-container" data-wpmozo-swiper="<?php echo esc_attr( wp_json_encode( $this->wpmozo_ae_get_slider_options(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) ); ?>">
								<div class="swiper-wrapper<?php echo esc_attr( $equal_height ); ?>">
									<?php
									foreach ( $swiper_layout_items as $index => $item ) {
										$logo_setting_key = $this->get_repeater_setting_key( 'logo_image', 'logo_list', $index );
										$logo_link        = '' !== $item[ 'logo_link' ][ 'url' ] ? 'wpmozo_ae_clickable' : '';
										$att_array        = array( 
											'class'   => array( 'wpmozo_ae_wrapper', 'wpmozo_ae_swiper_layout_item_' . $index, 'swiper-slide', 'elementor-repeater-item-' . $item[ '_id' ], $logo_link )
										 );
										'' !== $item[ 'logo_link' ][ 'url' ] ? $att_array[ 'onclick' ] = ( 'window.open( \'' . $item[ 'logo_link' ][ 'url' ] . '\',\'' . $item[ 'logo_link_target' ] . '\' )' ) : '';

										$this->add_render_attribute( 
											'swiper_layout_item' . $index,
											$att_array
										 );
										?>
												<div <?php $this->print_render_attribute_string( 'swiper_layout_item' . sanitize_key( $index ) ) ; ?> >
													<div class="single-image">
														<img src="<?php echo esc_url( $swiper_layout_items[ $index ][ 'logo_image' ][ 'url' ] ); ?> " alt=" <?php echo esc_attr( $swiper_layout_items[ $index ][ 'logo_alt_text' ] ); ?> ">
													</div>
												</div>
											<?php
									}
									?>
								</div><!-- swiper-wrapper -->
							</div><!-- swiper-container -->
				<?php
				if ( 'yes' === $show_arrow ) {
					$this->add_render_attribute( 'swiper_arrow_next', 
						array( 
							'class' => array( 'wpmozo_swiper_layout_icon_next', 'swiper-button-next' ),
							'aria-hidden' => 'true',
							'data-next_slide_arrow' => $settings[ 'next_slide_arrow' ][ 'value' ]
						 ) 
					 );				
					$this->add_render_attribute( 'swiper_arrow_prev', 
						array( 
							'class' => array( 'wpmozo_swiper_layout_icon_prev', 'swiper-button-prev' ),
							'aria-hidden' => 'true',
							'data-previous_slide_arrow' => $settings[ 'previous_slide_arrow' ][ 'value' ]
						 ) 
					 );
					if ( ! empty( $arrows_position ) ) {
						$this->add_render_attribute( 'data-arrow', array( 'data-arrows_desktop' => $arrows_position, 'data-arrows_tablet' => $arrows_position_tablet, 'data-arrows_phone' => $arrows_position_mobile ) );
						$arrows_position_data = '';
							$arrows_position_data .= $this->get_render_attribute_string( 'data-arrow' );
					}
					?>
					<div class="wpmozo_swiper_navigation" <?php echo  wp_kses_post( !empty( $arrows_position ) ? $arrows_position_data : '' ) ; ?> >
						<?php 
						if( 'svg' !== $settings[ 'next_slide_arrow' ][ 'library' ] ) {
							Icons_Manager::render_icon( 
								$settings[ 'next_slide_arrow' ],
								array( 
									'aria-hidden' => 'true',
									'class' => array( 'wpmozo_swiper_layout_icon_next', 'swiper-button-next' ),
									'data-next_slide_arrow' => $settings[ 'next_slide_arrow' ][ 'value' ]
								 ),
								'i'
							 );
							
						}
						if( 'svg' === $settings[ 'next_slide_arrow' ][ 'library' ] ) {	
							?><div <?php $this->print_render_attribute_string( 'swiper_arrow_next' )?> ><?php 
									Icons_Manager::render_icon( 
										$settings[ 'next_slide_arrow' ],
										array( 
											'aria-hidden' => 'true',
											'class' => array( 'wpmozo_swiper_layout_icon_next', 'swiper-button-next' ),
											'data-next_slide_arrow' => $settings[ 'next_slide_arrow' ][ 'value' ]
										 ),
										'i'
									 )
								?></div><?php
						} ?>  
						<?php 
							if( 'svg' !== $settings[ 'previous_slide_arrow' ][ 'library' ] ) {
								Icons_Manager::render_icon( 
									$settings[ 'previous_slide_arrow' ],
									array( 
										'aria-hidden' => 'true',
										'class' => array( 'wpmozo_swiper_layout_icon_prev', 'swiper-button-prev' ),
										'data-next_slide_arrow' => $settings[ 'previous_slide_arrow' ][ 'value' ]
									 ),
									'i'
								 );
								
							}
							if( 'svg' === $settings[ 'previous_slide_arrow' ][ 'library' ] ) {	
								?><div <?php $this->print_render_attribute_string( 'swiper_arrow_prev' ) ?>><?php
										Icons_Manager::render_icon( 
											$settings[ 'previous_slide_arrow' ],
											array( 
												'aria-hidden' => 'true',
												'class' => array( 'wpmozo_swiper_layout_icon_prev', 'swiper-button-prev' ),
												'data-previous_slide_arrow' => $settings[ 'previous_slide_arrow' ][ 'value' ]
											 ),
											'i'
										 )
								?></div><?php
							} ; ?> 
					</div>
					<?php
						if ( 'yes' === $show_arrow_on_hover ) {

							?>
							<style> 
								.<?php echo esc_html($order_class); ?> .wpmozo_swiper_navigation .swiper-button-prev { 
									visibility: hidden; 
									opacity: 0; 
									transition: all 300ms ease; 
								} .<?php echo esc_html($order_class); ?> .wpmozo_swiper_navigation .swiper-button-next {
									visibility: hidden; 
									opacity: 0; 
									transition: all 300ms ease;
								} .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_swiper_navigation .swiper-button-prev, 
								.<?php echo esc_html( $order_class ); ?>:hover .wpmozo_swiper_navigation .swiper-button-next {
									visibility: visible;
									opacity: 1;
								} .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_swiper_navigation .swiper-button-prev.swiper-button-disabled, .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_swiper_navigation .swiper-button-next.swiper-button-disabled {
									opacity: 0.35;
								} .<?php echo esc_html( $order_class ); ?> .wpmozo_arrows_outside .swiper-button-prev {
									'declaration' => 'left: 50px;
								} .<?php echo esc_html( $order_class ); ?> .wpmozo_arrows_outside .swiper-button-next {
									right: 50px;
								} .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_arrows_outside .swiper-button-prev {
									'declaration' => 'left: 0;
								} .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_arrows_outside .swiper-button-next {
									right: 0;
								} .<?php echo esc_html( $order_class ); ?> .wpmozo_arrows_inside .swiper-button-prev
									left: -50px;
								} .<?php echo esc_html( $order_class ); ?> .wpmozo_arrows_inside .swiper-button-next {
									right: -50px;
								} .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_arrows_inside .swiper-button-prev {
									left: 0;
								} .<?php echo esc_html( $order_class ); ?>:hover .wpmozo_arrows_inside .swiper-button-next {
									right: 0;
								}
						</style>
						<?php
					}
				}
				?>
					</div> <!-- wpmozo_swiper_layout_layout -->
				<?php

				if ( 'yes' === $show_control_dot ) {
					?>				
						<div class="wpmozo_swiper_pagination"><div class="swiper-pagination <?php echo  esc_attr( $control_dot_style ) ; ?>"></div></div>
					<?php
				}
				?>
				</div> <!-- wpmozo_swiper_wrapper -->
				<?php

			} else {
				?>
					<div class="entry">
						<h1>
							<?php echo esc_html__( 'No Result Found!', 'wpmozo-addons-lite-for-elementor' ); ?>
						</h1>
						<p>
							<?php echo esc_html__( 'The swiper layout you requested could not be found try changing your module settings or add some new cards.', 'wpmozo-addons-lite-for-elementor' ); ?> 
						</p>
					</div>
				<?php
			}
		}
	}
}