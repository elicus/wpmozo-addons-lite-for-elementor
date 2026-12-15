(function ($) {
	$(window).on("elementor/frontend/init", function () {
		var WPMOZOSeparator = elementorModules.frontend.handlers.Base.extend({
			bindEvents: function () {
				this.change();
			},
			change: function () {
				let $this = this.$element;
				$this.find(".wpmozo_ae_separator").length > 0 &&
					$this.find(".wpmozo_ae_separator").each(function () {
						let t = $(this).find(".wpmozo_ae_icon_wrapper").outerHeight(!0) / 2;
						$(this).css("padding-top", t + "px"),
							$(this).css("padding-bottom", t + "px"),
							$(this).css("width", "100%");
					});
			},
		});
		elementorFrontend.elementsHandler.attachHandler(
			"wpmozo_ae_separator",
			WPMOZOSeparator,
		);
	});
})(jQuery);
