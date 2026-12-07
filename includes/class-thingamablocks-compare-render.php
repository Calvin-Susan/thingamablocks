<?php
/**
 * Front-end rendering for the Before & After block.
 *
 * The visible parts are GenerateBlocks blocks inside the wrapper:
 *   data-compare-part="before"  the layer that sets the size (usually an Element
 *                               holding an Image and a "Before" label)
 *   data-compare-part="after"   the layer laid on top, cut away to the divider
 *   data-compare-part="handle"  the divider and its knob (visual only)
 *
 * The control itself is a real <input type="range"> this renderer adds, hidden
 * visually and drawn as the handle. A native range input is announced as a
 * slider and works with the keyboard and with mobile screen readers (swipe up
 * or down to change it), which a hand-made slider doesn't do reliably.
 *
 * Everything the split depends on (stacking, the cut, the handle's position) is
 * written into the parts' inline styles from one CSS variable,
 * --tmb-compare-position, so the first paint is already right and the block
 * needs no stylesheet. Moving the handle only changes that variable. The
 * editor mirrors these inline styles in CANVAS_CSS (src/compare/edit.js):
 * change both together.
 *
 * @package Thingamablocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Renders the Before & After block.
 */
class Thingamablocks_Compare_Render {
	/**
	 * Marks parts a comparison has processed, so an outer one leaves a nested
	 * one's parts alone.
	 */
	const OWNED = 'data-compare-owned';

	/**
	 * The CSS variable holding the divider's position.
	 */
	const POSITION_VAR = '--tmb-compare-position';

	/**
	 * Render callback.
	 *
	 * @param array  $attributes Block attributes.
	 * @param string $content    Saved inner-block HTML.
	 * @return string
	 */
	public static function render( $attributes, $content ) {
		$config   = self::config( $attributes );
		$vertical = 'vertical' === $config['orientation'];

		$styles = array(
			self::POSITION_VAR . ':' . self::percent( $config['start'] ),
			'position:relative',
			'overflow:hidden',
		);

		/*
		 * Added to the rendered tag below: WordPress's style filter in
		 * get_block_wrapper_attributes() drops these properties. They're fixed
		 * strings, so they're safe as-is.
		 */
		$late = array(
			// Its own stacking context, so the layers' z-index stays inside it.
			'isolation:isolate',
		);

		// Dragging anywhere on the image: let the page still scroll the other way.
		if ( 'anywhere' === $config['interaction'] ) {
			$styles[] = 'cursor:' . ( $vertical ? 'ns-resize' : 'ew-resize' );
			$late[]   = 'touch-action:' . ( $vertical ? 'pan-x' : 'pan-y' );
		}

		$wrapper = array(
			'class'            => 'tmb-compare',
			'data-tmb-compare' => wp_json_encode( $config ),
			'data-orientation' => $config['orientation'],
			// Trailing ";" because WordPress before 7.0 joins block styles with a space.
			'style'            => implode( ';', $styles ) . ';',
		);

		if ( ! empty( $attributes['anchor'] ) ) {
			$wrapper['id'] = $attributes['anchor'];
		}

		list( $inner, $found ) = self::decorate_parts( $content, $config );

		// The control only makes sense with both layers.
		if ( isset( $found['before'], $found['after'] ) ) {
			$inner .= self::range( $config );
		}

		$html = sprintf(
			'<div %1$s>%2$s</div>',
			get_block_wrapper_attributes( $wrapper ),
			$inner
		);

		if ( class_exists( 'WP_HTML_Tag_Processor' ) ) {
			$processor = new WP_HTML_Tag_Processor( $html );

			if ( $processor->next_tag() ) {
				$style = rtrim( (string) $processor->get_attribute( 'style' ), '; ' );
				$processor->set_attribute( 'style', $style . ';' . implode( ';', $late ) . ';' );
				$html = $processor->get_updated_html();
			}
		}

		return $html;
	}

	/**
	 * The config the front-end script reads. Every value is whitelisted or
	 * clamped here; the script checks them again (data attributes can be forged).
	 *
	 * @param array $attributes Block attributes.
	 * @return array
	 */
	public static function config( $attributes ) {
		$orientation = $attributes['orientation'] ?? 'horizontal';
		$interaction = $attributes['interaction'] ?? 'handle';
		$before      = self::label( $attributes['beforeLabel'] ?? '', __( 'Before', 'thingamablocks' ) );
		$after       = self::label( $attributes['afterLabel'] ?? '', __( 'After', 'thingamablocks' ) );
		$name        = self::label( $attributes['ariaLabel'] ?? '', __( 'Before and after comparison', 'thingamablocks' ) );

		return array(
			'start'       => self::clamp( $attributes['startPosition'] ?? 50 ),
			'orientation' => in_array( $orientation, array( 'horizontal', 'vertical' ), true ) ? $orientation : 'horizontal',
			'interaction' => in_array( $interaction, array( 'handle', 'anywhere', 'hover' ), true ) ? $interaction : 'handle',
			'hint'        => ! isset( $attributes['hint'] ) || ! empty( $attributes['hint'] ),
			'name'        => $name,
			'before'      => $before,
			'after'       => $after,
			// What a screen reader says for the value, e.g. "Before 60%, after 40%".
			// {before}/{after} are the side names, {b}/{a} the percentages.
			'valueText'   => sprintf(
				/* translators: 1: name of the first image ("Before"), 2: how much of it shows ("60%"), 3: name of the second image ("After"), 4: how much of it shows ("40%"). */
				__( '%1$s %2$s, %3$s %4$s', 'thingamablocks' ),
				'{before}',
				'{b}',
				'{after}',
				'{a}'
			),
		);
	}

	/**
	 * A position in percent, 0–100, to one decimal place.
	 *
	 * @param mixed $value Value.
	 * @return float
	 */
	public static function clamp( $value ) {
		$value = is_numeric( $value ) ? (float) $value : 50.0;

		return round( max( 0.0, min( 100.0, $value ) ), 1 );
	}

	/**
	 * A plain-text label, or the default when it's empty.
	 *
	 * @param mixed  $value    Typed label.
	 * @param string $fallback Default.
	 * @return string
	 */
	private static function label( $value, $fallback ) {
		$value = is_string( $value ) ? trim( sanitize_text_field( $value ) ) : '';

		return '' !== $value ? mb_substr( $value, 0, 150 ) : $fallback;
	}

	/**
	 * "37.5%" from a clamped number (no locale decimal comma).
	 *
	 * @param float $value Clamped position.
	 * @return string
	 */
	private static function percent( $value ) {
		return rtrim( rtrim( number_format( (float) $value, 1, '.', '' ), '0' ), '.' ) . '%';
	}

	/**
	 * The value text for a position.
	 *
	 * @param array $config Config.
	 * @param float $value  Position.
	 * @return string
	 */
	private static function value_text( $config, $value ) {
		return strtr(
			$config['valueText'],
			array(
				'{before}' => $config['before'],
				'{after}'  => $config['after'],
				'{b}'      => round( $value ) . '%',
				'{a}'      => ( 100 - round( $value ) ) . '%',
			)
		);
	}

	/**
	 * The range input: the block's one control. Hidden until the script starts,
	 * since without JavaScript it couldn't move anything.
	 *
	 * @param array $config Config.
	 * @return string
	 */
	private static function range( $config ) {
		$vertical = 'vertical' === $config['orientation'];

		$start = round( $config['start'] );

		/*
		 * Top to bottom, the value is the second image's share, so the native
		 * "up" (Up arrow, Page Up, a screen reader's swipe up) moves the divider
		 * up, as aria-orientation="vertical" says it will.
		 */
		$attributes = array(
			'type'           => 'range',
			'class'          => 'tmb-compare__range',
			'min'            => '0',
			'max'            => '100',
			'step'           => '1',
			'value'          => (string) ( $vertical ? 100 - $start : $start ),
			'aria-label'     => $config['name'],
			'aria-valuetext' => self::value_text( $config, $config['start'] ),
			// Arrow keys always mean "towards the right", on RTL sites too.
			'dir'            => 'ltr',
			'hidden'         => 'hidden',
			/*
			 * Invisible and click-through, but the size of the handle and on
			 * the divider: a touch screen reader finds it by exploring there,
			 * and draws its focus outline around the handle.
			 */
			'style'          => 'position:absolute;z-index:3;margin:0;padding:0;border:0;opacity:0;pointer-events:none;-webkit-appearance:none;appearance:none;'
				. ( $vertical
					? 'left:0;width:100%;height:2.75rem;top:var(' . self::POSITION_VAR . ');transform:translateY(-50%);'
					: 'top:0;height:100%;width:2.75rem;left:var(' . self::POSITION_VAR . ');transform:translateX(-50%);' ),
		);

		if ( $vertical ) {
			$attributes['aria-orientation'] = 'vertical';
		}

		$html = '<input';

		foreach ( $attributes as $name => $value ) {
			$html .= ' ' . $name . '="' . esc_attr( $value ) . '"';
		}

		return $html . ' />';
	}

	/**
	 * Add the inline styles each part needs, and keep images from being dragged
	 * as files while the handle moves.
	 *
	 * @param string $content Inner HTML.
	 * @param array  $config  Config.
	 * @return array [ HTML, parts found (part => true) ].
	 */
	private static function decorate_parts( $content, $config ) {
		$found = array();

		if ( '' === trim( $content ) || ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
			return array( $content, $found );
		}

		$vertical  = 'vertical' === $config['orientation'];
		$position  = 'var(' . self::POSITION_VAR . ')';
		$processor = new WP_HTML_Tag_Processor( $content );

		/*
		 * A nested comparison renders first (inner blocks do) and marks every
		 * part it claims, duplicates included, as owned; those are skipped.
		 */
		while ( $processor->next_tag() ) {
			if ( 'IMG' === $processor->get_tag() && null === $processor->get_attribute( 'draggable' ) ) {
				$processor->set_attribute( 'draggable', 'false' );
			}

			$part = $processor->get_attribute( 'data-compare-part' );

			if ( ! is_string( $part ) || null !== $processor->get_attribute( self::OWNED ) ) {
				continue;
			}

			if ( ! in_array( $part, array( 'before', 'after', 'handle' ), true ) ) {
				continue;
			}

			$processor->set_attribute( self::OWNED, '' );
			$processor->set_attribute( 'data-orientation', $config['orientation'] );

			// Only the first of each part is used; later duplicates are left as they are.
			if ( isset( $found[ $part ] ) ) {
				continue;
			}

			$found[ $part ] = true;

			switch ( $part ) {
				case 'before':
					$extra = 'position:relative;z-index:0';
					break;

				case 'after':
					// Laid over the before layer, cut away up to the divider.
					$cut   = $vertical ? "inset({$position} 0 0 0)" : "inset(0 0 0 {$position})";
					$extra = "position:absolute;top:0;right:0;bottom:0;left:0;z-index:1;clip-path:{$cut}";
					break;

				default:
					// The divider: visual only (the range input is the control).
					$processor->set_attribute( 'aria-hidden', 'true' );
					$extra = $vertical
						? "position:absolute;z-index:2;left:0;right:0;top:{$position};transform:translateY(-50%);touch-action:none;cursor:ns-resize"
						: "position:absolute;z-index:2;top:0;bottom:0;left:{$position};transform:translateX(-50%);touch-action:none;cursor:ew-resize";
					break;
			}

			$style = rtrim( (string) $processor->get_attribute( 'style' ), '; ' );
			$processor->set_attribute( 'style', ( '' !== $style ? $style . ';' : '' ) . $extra . ';' );
		}

		return array( $processor->get_updated_html(), $found );
	}
}
