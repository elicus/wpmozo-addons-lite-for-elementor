(function ($) {
	$(window).on("elementor/frontend/init", function () {
		var WPMOZOImageCardTicker = elementorModules.frontend.handlers.Base.extend({
			bindEvents: function () {
				this.change();
			},
			
			change: function () {
				const $imagecardticker = this.$element.find('.wpmozo_image_card_ticker');
				if (!$imagecardticker.length) return;

				$imagecardticker.each(function () {
					let $thisObj = $(this),
						$wrapper = $thisObj.find('.wpmozo_image_card_ticker_wrapper');

					let layout = $wrapper.data('layout') ?? 'marquee';
					

					// One context per media query, as gsap.matchMedia() gave.
					let mm = wpmozoTickerMatchMedia();

					// add a media query. When it matches, the associated function will run
					mm.add("(min-width: 1024px)", (ctx) => {
						if ('marquee' === layout) {
								wpmozoInitImageCardTickerMarquee($wrapper, ctx);
						} else if ('3d_circular' === layout) {
								wpmozoInitImageCardTicker3DCircle($wrapper, ctx);
						} else if ('curve' === layout) {
								wpmozoInitImageCardTickerCurve($wrapper, ctx);
						}
					});

					mm.add("(max-width: 1024px) and (min-width: 768px)", (ctx) => {
						if ('marquee' === layout) {
								wpmozoInitImageCardTickerMarqueeTablet($wrapper, ctx);
						} else if ('3d_circular' === layout) {
								wpmozoInitImageCardTicker3DCircleTablet($wrapper, ctx);
						} else if ('curve' === layout) {
								wpmozoInitImageCardTickerCurveTablet($wrapper, ctx);
						}
					});

					mm.add("(max-width: 767px)", (ctx) => {
						if ('marquee' === layout) {
								wpmozoInitImageCardTickerMarqueeMobile($wrapper, ctx);
						} else if ('3d_circular' === layout) {
								wpmozoInitImageCardTicker3DCircleMobile($wrapper, ctx);
						} else if ('curve' === layout) {
								wpmozoInitImageCardTickerCurveMobile($wrapper, ctx);
						}
					});

					
				});

				// Unitless sizes are pixels, as GSAP read them.
				function px(value) {
					return ('number' === typeof value || /^-?[\d.]+$/.test(String(value).trim())) ? value + 'px' : value;
				}

				// A card on the 3D ring. GSAP turned "z: radius" with a transform origin
				// of -radius into this translation, after the stylesheet's centring.
				function ring(radius, angle) {
					let rad = angle * Math.PI / 180;
					return 'translate(-50%, -50%) translate3d(' + (radius * Math.sin(rad)) + 'px, 0px, ' + (radius * Math.cos(rad)) + 'px) rotateY(' + angle + 'deg)';
				}

				// What a breakpoint changed: inline styles it set and loops it started.
				function wpmozoTickerContext() {
					let styles = new Map(),
						loops  = [];
					return {
						set: function (el, props) {
							if (!styles.has(el)) {
								styles.set(el, el.getAttribute('style'));
							}
							Object.keys(props).forEach(function (key) {
								el.style[key] = props[key];
							});
						},
						// An endless linear loop over `seconds`, like repeat: -1, ease: 'none'.
						loop: function (el, props, seconds) {
							if (!styles.has(el)) {
								styles.set(el, el.getAttribute('style'));
							}
							let params = Object.assign({ duration: parseFloat(seconds) * 1000, ease: 'linear', loop: true }, props);
							let animation = window.anime.animate(el, params);
							loops.push(animation);
							return animation;
						},
						revert: function () {
							loops.forEach(function (animation) {
								animation.cancel();
							});
							loops = [];
							styles.forEach(function (style, el) {
								if (null === style) {
									el.removeAttribute('style');
								} else {
									el.setAttribute('style', style);
								}
							});
							styles.clear();
						}
					};
				}

				// Runs a function while its media query matches and reverts it after.
				function wpmozoTickerMatchMedia() {
					return {
						add: function (query, run) {
							if (!window.anime) {
								return;
							}
							let mql = window.matchMedia(query),
								ctx = null;
							let apply = function () {
								if (ctx) {
									ctx.revert();
									ctx = null;
								}
								if (mql.matches) {
									ctx = wpmozoTickerContext();
									run(ctx);
								}
							};
							if (mql.addEventListener) {
								mql.addEventListener('change', apply);
							} else {
								mql.addListener(apply);
							}
							apply();
						}
					};
				}

				// Marquee mobile responsive.
				function wpmozoInitImageCardTickerMarqueeMobile($wrapper, ctx) {
							
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');
		
					let direction = $wrapper.data('direction_mobile') || 'left',
						imgWidth = $wrapper.data('image_width_mobile') || '200',
						imgHeight = $wrapper.data('image_height_mobile') || '150',
						imgGap = $wrapper.data('image_gap_mobile'),
						speed = $wrapper.data('ticker_speed_mobile') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes',
						isVertical = ['top', 'bottom'].includes(direction);
		
					if ((!imgGap || '' === imgGap) && (0 !== parseInt(imgGap))) {
						imgGap = '30';
					}
		
					let $scWidth = isVertical ? $(window).height() : $(window).width();
					let $imgSize = isVertical ? +imgHeight : +imgWidth;
					let distance = (($imgSize) + +imgGap) * +$innerWrap.children().length;
					let amount = Math.ceil($scWidth / $imgSize);
					amount = Math.ceil(amount / $innerWrap.children().length);
		
					let html = $innerWrap.html();
					for (let i = 0; i < amount; i++) {
						const $clones = $(html).map(function () {
							return $(this).addClass('wpmozo-cloned-item')[0];
						});
						$innerWrap.append($clones);
					}
		
					let [startPos, endPos] = ['right', 'bottom'].includes(direction) ? [-distance, 0] : [0, -distance];
					let prop = isVertical ? 'y' : 'x';
					if (['right', 'bottom'].includes(direction)) {
						ctx.set($innerWrap[0], { transform: ('x' === prop ? 'translateX(' : 'translateY(') + startPos + 'px)' });
					}
		
					let $items = $innerWrap.children();
					$items.each((i, card) => {
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), marginRight: px(isVertical ? 0 : imgGap), marginBottom: px(isVertical ? imgGap : 0) });
					});
		
					let tween = ctx.loop($innerWrap[0], { [prop]: [startPos, endPos] }, speed);
		
					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
		
					$wrapper.addClass("marquee-inited");
				}
				// Marquee tablet responsive.
				function wpmozoInitImageCardTickerMarqueeTablet($wrapper, ctx) {
							
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');
		
					let direction = $wrapper.data('direction_tablet') || 'left',
						imgWidth = $wrapper.data('image_width_tablet') || '200',
						imgHeight = $wrapper.data('image_height_tablet') || '150',
						imgGap = $wrapper.data('image_gap_tablet'),
						speed = $wrapper.data('ticker_speed_tablet') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes',
						isVertical = ['top', 'bottom'].includes(direction);
		
					if ((!imgGap || '' === imgGap) && (0 !== parseInt(imgGap))) {
						imgGap = '30';
					}
		
					let $scWidth = isVertical ? $(window).height() : $(window).width();
					let $imgSize = isVertical ? +imgHeight : +imgWidth;
					let distance = (($imgSize) + +imgGap) * +$innerWrap.children().length;
					let amount = Math.ceil($scWidth / $imgSize);
					amount = Math.ceil(amount / $innerWrap.children().length);
		
					let html = $innerWrap.html();
					for (let i = 0; i < amount; i++) {
						const $clones = $(html).map(function () {
							return $(this).addClass('wpmozo-cloned-item')[0];
						});
						$innerWrap.append($clones);
					}
		
					let [startPos, endPos] = ['right', 'bottom'].includes(direction) ? [-distance, 0] : [0, -distance];
					let prop = isVertical ? 'y' : 'x';
					if (['right', 'bottom'].includes(direction)) {
						ctx.set($innerWrap[0], { transform: ('x' === prop ? 'translateX(' : 'translateY(') + startPos + 'px)' });
					}
		
					let $items = $innerWrap.children();
					$items.each((i, card) => {
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), marginRight: px(isVertical ? 0 : imgGap), marginBottom: px(isVertical ? imgGap : 0) });
					});
		
					let tween = ctx.loop($innerWrap[0], { [prop]: [startPos, endPos] }, speed);
		
					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
		
					$wrapper.addClass("marquee-inited");
				}
				// Marquee desktop responsive.
				function wpmozoInitImageCardTickerMarquee($wrapper, ctx) {
					
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');

					let direction = $wrapper.data('direction') || 'left',
						imgWidth = $wrapper.data('image_width') || '200',
						imgHeight = $wrapper.data('image_height') || '150',
						imgGap = $wrapper.data('image_gap'),
						speed = $wrapper.data('ticker_speed') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes',
						isVertical = ['top', 'bottom'].includes(direction);

					if ((!imgGap || '' === imgGap) && (0 !== parseInt(imgGap))) {
						imgGap = '30';
					}

					let $scWidth = isVertical ? $(window).height() : $(window).width();
					let $imgSize = isVertical ? +imgHeight : +imgWidth;
					let distance = (($imgSize) + +imgGap) * +$innerWrap.children().length;
					let amount = Math.ceil($scWidth / $imgSize);
					amount = Math.ceil(amount / $innerWrap.children().length);

					let html = $innerWrap.html();
					for (let i = 0; i < amount; i++) {
						const $clones = $(html).map(function () {
							return $(this).addClass('wpmozo-cloned-item')[0];
						});
						$innerWrap.append($clones);
					}

					let [startPos, endPos] = ['right', 'bottom'].includes(direction) ? [-distance, 0] : [0, -distance];
					let prop = isVertical ? 'y' : 'x';
					if (['right', 'bottom'].includes(direction)) {
						ctx.set($innerWrap[0], { transform: ('x' === prop ? 'translateX(' : 'translateY(') + startPos + 'px)' });
					}

					let $items = $innerWrap.children();
					$items.each((i, card) => {
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), marginRight: px(isVertical ? 0 : imgGap), marginBottom: px(isVertical ? imgGap : 0) });
					});

					let tween = ctx.loop($innerWrap[0], { [prop]: [startPos, endPos] }, speed);

					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}

					$wrapper.addClass("marquee-inited");
				}

				// 3D Circular mobile responsive.
				function wpmozoInitImageCardTicker3DCircleMobile($wrapper, ctx) {
					
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');

					let imgWidth = $wrapper.data('image_width_mobile') || '200',
						imgHeight = $wrapper.data('image_height_mobile') || '150',
						direction = $wrapper.data('direction_mobile') || 'left',
						imgGap = $wrapper.data('image_gap_mobile'),
						speed = $wrapper.data('ticker_speed_mobile') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes',
						totalCards = $innerWrap.children().length,
						spacingFactor = 1;

					let baseRadius = (imgWidth / 2) / Math.tan(Math.PI / totalCards);
					let radius = baseRadius * spacingFactor + (+imgGap / 2);

					$wrapper.addClass('circle-carousel');

					$innerWrap.children().each((i, card) => {
						let angle = (360 / totalCards) * i;
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), transform: ring(radius, angle) });
					});

					// Direction logic (360 or -360)
					let rotationAmount = (direction === 'left') ? 360 : -360;

					ctx.set($innerWrap[0], { transformOrigin: '50% 50%', transformStyle: 'preserve-3d', overflow: 'visible', position: 'relative' });
					let tween = ctx.loop($innerWrap[0], { rotateY: [0, rotationAmount] }, speed);

					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
				}
				// 3D Circular tablet responsive.
				function wpmozoInitImageCardTicker3DCircleTablet($wrapper, ctx) {
					
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');

					let imgWidth = $wrapper.data('image_width_tablet') || '200',
						imgHeight = $wrapper.data('image_height_tablet') || '150',
						direction = $wrapper.data('direction_tablet') || 'left',
						imgGap = $wrapper.data('image_gap_tablet'),
						speed = $wrapper.data('ticker_speed_tablet') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes',
						totalCards = $innerWrap.children().length,
						spacingFactor = 1;

					let baseRadius = (imgWidth / 2) / Math.tan(Math.PI / totalCards);
					let radius = baseRadius * spacingFactor + (+imgGap / 2);

					$wrapper.addClass('circle-carousel');

					$innerWrap.children().each((i, card) => {
						let angle = (360 / totalCards) * i;
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), transform: ring(radius, angle) });
					});

					// Direction logic (360 or -360)
					let rotationAmount = (direction === 'left') ? 360 : -360;

					ctx.set($innerWrap[0], { transformOrigin: '50% 50%', transformStyle: 'preserve-3d', overflow: 'visible', position: 'relative' });
					let tween = ctx.loop($innerWrap[0], { rotateY: [0, rotationAmount] }, speed);

					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
				}
				// 3D Circular desktop responsive.
				function wpmozoInitImageCardTicker3DCircle($wrapper, ctx) {
					
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');

					let imgWidth = $wrapper.data('image_width') || '200',
						imgHeight = $wrapper.data('image_height') || '150',
						direction = $wrapper.data('direction') || 'left',
						imgGap = $wrapper.data('image_gap'),
						speed = $wrapper.data('ticker_speed') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes',
						totalCards = $innerWrap.children().length,
						spacingFactor = 1;

					let baseRadius = (imgWidth / 2) / Math.tan(Math.PI / totalCards);
					let radius = baseRadius * spacingFactor + (+imgGap / 2);

					$wrapper.addClass('circle-carousel');

					$innerWrap.children().each((i, card) => {
						let angle = (360 / totalCards) * i;
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), transform: ring(radius, angle) });
					});

					// Direction logic (360 or -360)
					let rotationAmount = (direction === 'left') ? 360 : -360;

					ctx.set($innerWrap[0], { transformOrigin: '50% 50%', transformStyle: 'preserve-3d', overflow: 'visible', position: 'relative' });
					let tween = ctx.loop($innerWrap[0], { rotateY: [0, rotationAmount] }, speed);

					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
				}

				// Curve mobile responsive.
				function wpmozoInitImageCardTickerCurveMobile($wrapper, ctx) {
									
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');
				
					let imgWidth = $wrapper.data('image_width_mobile') || '200',
						imgHeight = $wrapper.data('image_height_mobile') || '150',
						direction = $wrapper.data('direction_mobile') || 'left',
						imgGap = $wrapper.data('image_gap_mobile'),
						speed = $wrapper.data('ticker_speed_mobile') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes';
				
					let totalItemWidth = (+imgWidth + +imgGap) * $innerWrap.children().length;
				
					let amount = Math.ceil($(window).width() / imgWidth);
					amount = Math.ceil(amount / $innerWrap.children().length);
				
					let html = $innerWrap.html();
				
					if (direction === 'left') {
						for (let i = 0; i < amount; i++) {
							const $clones = $(html).map(function () {
								return $(this).clone().addClass('wpmozo-cloned-item')[0];
							});
							$innerWrap.append($clones);
						}
					} else if (direction === 'right') {
						for (let i = 0; i < amount; i++) {
							const $clones = $(html).map(function () {
								return $(this).clone().addClass('wpmozo-cloned-item')[0];
							});
							$innerWrap.prepend($clones);
						}
					}
				
					$wrapper.addClass('curve-carousel');
				
					let $items = $innerWrap.children();
					$items.each((i, card) => {
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), marginRight: px(imgGap) });
					});
				
					// Determine animation start and end positions
					let startX = 0;
					let endX = 0;
				
					if (direction === 'left') {
						startX = 0;
						endX = -totalItemWidth;
					} else if (direction === 'right') {
						startX = -totalItemWidth;
						endX = 0;
					}
				
					// Set initial position
					ctx.set($innerWrap[0], { transform: 'translateX(' + startX + 'px)' });
				
					// Animate the ticker loop (Anime.js)
					let tween = ctx.loop($innerWrap[0], { x: [startX, endX] }, speed);
				
					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
				}
				// Curve tablet responsive.
				function wpmozoInitImageCardTickerCurveTablet($wrapper, ctx) {
									
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');
				
					let imgWidth = $wrapper.data('image_width_tablet') || '200',
						imgHeight = $wrapper.data('image_height_tablet') || '150',
						direction = $wrapper.data('direction_tablet') || 'left',
						imgGap = $wrapper.data('image_gap_tablet'),
						speed = $wrapper.data('ticker_speed_tablet') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes';
				
					let totalItemWidth = (+imgWidth + +imgGap) * $innerWrap.children().length;
				
					let amount = Math.ceil($(window).width() / imgWidth);
					amount = Math.ceil(amount / $innerWrap.children().length);
				
					let html = $innerWrap.html();
				
					if (direction === 'left') {
						for (let i = 0; i < amount; i++) {
							const $clones = $(html).map(function () {
								return $(this).clone().addClass('wpmozo-cloned-item')[0];
							});
							$innerWrap.append($clones);
						}
					} else if (direction === 'right') {
						for (let i = 0; i < amount; i++) {
							const $clones = $(html).map(function () {
								return $(this).clone().addClass('wpmozo-cloned-item')[0];
							});
							$innerWrap.prepend($clones);
						}
					}
				
					$wrapper.addClass('curve-carousel');
				
					let $items = $innerWrap.children();
					$items.each((i, card) => {
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), marginRight: px(imgGap) });
					});
				
					// Determine animation start and end positions
					let startX = 0;
					let endX = 0;
				
					if (direction === 'left') {
						startX = 0;
						endX = -totalItemWidth;
					} else if (direction === 'right') {
						startX = -totalItemWidth;
						endX = 0;
					}
				
					// Set initial position
					ctx.set($innerWrap[0], { transform: 'translateX(' + startX + 'px)' });
				
					// Animate the ticker loop (Anime.js)
					let tween = ctx.loop($innerWrap[0], { x: [startX, endX] }, speed);
				
					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
				}
				// Curve desktop responsive.
				function wpmozoInitImageCardTickerCurve($wrapper, ctx) {
									
					let $innerWrap = $wrapper.find('.wpmozo_image_card_ticker_inner');
				
					let imgWidth = $wrapper.data('image_width') || '200',
						imgHeight = $wrapper.data('image_height') || '150',
						direction = $wrapper.data('direction') || 'left',
						imgGap = $wrapper.data('image_gap'),
						speed = $wrapper.data('ticker_speed') || '45',
						pauseOnHover = $wrapper.data('pause_on_hover') || 'yes';
				
					let totalItemWidth = (+imgWidth + +imgGap) * $innerWrap.children().length;
				
					let amount = Math.ceil($(window).width() / imgWidth);
					amount = Math.ceil(amount / $innerWrap.children().length);
				
					let html = $innerWrap.html();
				
					if (direction === 'left') {
						for (let i = 0; i < amount; i++) {
							const $clones = $(html).map(function () {
								return $(this).clone().addClass('wpmozo-cloned-item')[0];
							});
							$innerWrap.append($clones);
						}
					} else if (direction === 'right') {
						for (let i = 0; i < amount; i++) {
							const $clones = $(html).map(function () {
								return $(this).clone().addClass('wpmozo-cloned-item')[0];
							});
							$innerWrap.prepend($clones);
						}
					}
				
					$wrapper.addClass('curve-carousel');
				
					let $items = $innerWrap.children();
					$items.each((i, card) => {
						ctx.set(card, { width: px(imgWidth), height: px(imgHeight), marginRight: px(imgGap) });
					});
				
					// Determine animation start and end positions
					let startX = 0;
					let endX = 0;
				
					if (direction === 'left') {
						startX = 0;
						endX = -totalItemWidth;
					} else if (direction === 'right') {
						startX = -totalItemWidth;
						endX = 0;
					}
				
					// Set initial position
					ctx.set($innerWrap[0], { transform: 'translateX(' + startX + 'px)' });
				
					// Animate the ticker loop (Anime.js)
					let wrapWidth = $wrapper.width(),
						wrapHalf = wrapWidth/2,
						wrapQart = wrapWidth/4,
						wrap3Quart = wrapQart*3,
						wrapHeight = $wrapper.height(),
						wrapHHalf = wrapHeight/2,
						wrapHQart = wrapHeight/4,
						wrapH3Quart = wrapHQart*3;
					let tween = ctx.loop($innerWrap[0], { x: [startX, endX] }, speed);

					let svgHtmlMac = '<svg width="0" height="0" style="position:absolute"> <defs> <mask id="wpmozo_image_card_ticker_curve_mask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse"> <rect width="100%" height="100%" fill="black" /> <path d="M0,0 Q'+wrapHalf+','+wrapHQart+' '+wrapWidth+',0 V'+wrapHeight+' Q'+wrapHalf+','+wrapH3Quart+' 0,'+wrapHeight+' Z" fill="white" /> </mask> </defs> </svg>';

					let svgHtmlChr = '<svg width="0" height="0" style="position:absolute"> <defs> <mask id="wpmozo_image_card_ticker_curve_mask" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox"> <rect width="100%" height="100%" fill="black" /> <path d="M0,0 Q0.5,0.25 1,0 V1 Q0.5,0.75 0,1 Z" fill="white" /> </mask> </defs> </svg>';

					// Pause on hover
					if (pauseOnHover === 'yes') {
						$innerWrap.on('mouseenter', 'img', () => tween.pause());
						$innerWrap.on('mouseleave', 'img', () => tween.resume());
					}
					if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
						$wrapper.append(svgHtmlMac);
					} else{
						$wrapper.append(svgHtmlChr);
					}
				}								
			},
		});

		elementorFrontend.elementsHandler.attachHandler("wpmozo_ae_image_card_ticker", WPMOZOImageCardTicker);
	});
})(jQuery);