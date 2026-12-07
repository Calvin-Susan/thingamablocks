<?php
/**
 * Demo section: a Before & After comparison (the "Classic" layout), with the
 * test photo in black and white as the "before".
 *
 * Demo content for the local test site (rendered by playground/blueprint.json),
 * not part of the plugin: block markup exported from the editor.
 *
 * @package Thingamablocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$tmb_photo = thingamablocks_demo_photo();
?>
<!-- wp:generateblocks/element {"uniqueId":"cmpdemo1","tagName":"section","styles":{"maxWidth":"40rem","marginLeft":"auto","marginRight":"auto","paddingTop":"3rem","paddingBottom":"3rem"},"css":".gb-element-cmpdemo1{margin-left:auto;margin-right:auto;max-width:40rem;padding-bottom:3rem;padding-top:3rem}"} -->
<section class="gb-element-cmpdemo1"><!-- wp:thingamablocks/compare {"ariaLabel":"<?php echo thingamablocks_pattern_json_string( __( 'Photo, before and after', 'thingamablocks' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON-encoded. ?>"} -->
<!-- wp:generateblocks/element {"uniqueId":"59c9fb7c","tagName":"div","globalClasses":["tmb-compare__layer"],"htmlAttributes":{"data-compare-part":"before"},"metadata":{"name":"Before"}} -->
<div class="tmb-compare__layer" data-compare-part="before"><!-- wp:generateblocks/media {"uniqueId":"bd3f90e5","tagName":"img","styles":{"filter":"grayscale(1) brightness(0.85)"},"css":".gb-media-bd3f90e5{filter:grayscale(1) brightness(0.85)}","globalClasses":["tmb-compare__image"],"htmlAttributes":{"src":"<?php echo esc_url( $tmb_photo['url'] ); ?>","alt":"<?php echo thingamablocks_pattern_json_string( __( 'The room before: in black and white', 'thingamablocks' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON-encoded. ?>","width":"400","height":"300"},"mediaId":<?php echo (int) $tmb_photo['id']; ?>,"metadata":{"name":"Image"}} -->
<img class="tmb-compare__image gb-media-bd3f90e5" src="<?php echo esc_url( $tmb_photo['url'] ); ?>" alt="<?php echo esc_attr__( 'The room before: in black and white', 'thingamablocks' ); ?>" width="400" height="300"/>
<!-- /wp:generateblocks/media -->

<!-- wp:generateblocks/text {"uniqueId":"8a53279e","tagName":"span","globalClasses":["tmb-compare__label","tmb-compare__label\u002d\u002dbefore"],"metadata":{"name":"Label"}} -->
<span class="gb-text tmb-compare__label tmb-compare__label--before"><?php echo esc_html__( 'Before', 'thingamablocks' ); ?></span>
<!-- /wp:generateblocks/text --></div>
<!-- /wp:generateblocks/element -->

<!-- wp:generateblocks/element {"uniqueId":"36b05372","tagName":"div","globalClasses":["tmb-compare__layer"],"htmlAttributes":{"data-compare-part":"after"},"metadata":{"name":"After"}} -->
<div class="tmb-compare__layer" data-compare-part="after"><!-- wp:generateblocks/media {"uniqueId":"98da2dad","tagName":"img","globalClasses":["tmb-compare__image"],"htmlAttributes":{"src":"<?php echo esc_url( $tmb_photo['url'] ); ?>","alt":"<?php echo thingamablocks_pattern_json_string( __( 'The room after: in full colour', 'thingamablocks' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON-encoded. ?>","width":"400","height":"300"},"mediaId":<?php echo (int) $tmb_photo['id']; ?>,"metadata":{"name":"Image"}} -->
<img class="tmb-compare__image" src="<?php echo esc_url( $tmb_photo['url'] ); ?>" alt="<?php echo esc_attr__( 'The room after: in full colour', 'thingamablocks' ); ?>" width="400" height="300"/>
<!-- /wp:generateblocks/media -->

<!-- wp:generateblocks/text {"uniqueId":"376bf1c8","tagName":"span","globalClasses":["tmb-compare__label","tmb-compare__label\u002d\u002dafter"],"metadata":{"name":"Label"}} -->
<span class="gb-text tmb-compare__label tmb-compare__label--after"><?php echo esc_html__( 'After', 'thingamablocks' ); ?></span>
<!-- /wp:generateblocks/text --></div>
<!-- /wp:generateblocks/element -->

<!-- wp:generateblocks/element {"uniqueId":"792985a3","tagName":"div","globalClasses":["tmb-compare__handle"],"htmlAttributes":{"data-compare-part":"handle"},"metadata":{"name":"Handle"}} -->
<div class="tmb-compare__handle" data-compare-part="handle"><!-- wp:generateblocks/element {"uniqueId":"d8955e91","tagName":"div","globalClasses":["tmb-compare__line"],"metadata":{"name":"Line"}} -->
<div class="tmb-compare__line"></div>
<!-- /wp:generateblocks/element -->

<!-- wp:generateblocks/element {"uniqueId":"e03ec951","tagName":"div","globalClasses":["tmb-compare__knob"],"metadata":{"name":"Knob"}} -->
<div class="tmb-compare__knob"><!-- wp:generateblocks/shape {"uniqueId":"8502d22f","metadata":{"name":"Arrows"}} -->
<span class="gb-shape"><svg fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 6.2 3.8 12l5.8 5.8 1.6-1.6L7 12l4.2-4.2Zm4.8 0-1.6 1.6L17 12l-4.2 4.2 1.6 1.6 5.8-5.8Z"></path></svg></span>
<!-- /wp:generateblocks/shape --></div>
<!-- /wp:generateblocks/element --></div>
<!-- /wp:generateblocks/element -->
<!-- /wp:thingamablocks/compare --></section>
<!-- /wp:generateblocks/element -->
