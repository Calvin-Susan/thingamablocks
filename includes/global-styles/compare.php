<?php
/**
 * Default Global Styles for the Before & After block's starting layouts
 * (src/compare/templates.js). Base classes before their modifiers.
 *
 * What the split depends on (stacking, the cut, where the handle sits) isn't
 * here: the renderer writes it inline, so it can't be lost by restyling.
 * These classes are only the look.
 *
 * Colours are fixed rather than theme colours: they sit on photographs, not on
 * the page background, so they mustn't change with a dark mode.
 *   - Labels: white on 65% black, at least 7:1 over a white photo.
 *   - Knob: white with a 50% black ring, at least 3:1 against any photo
 *     (WCAG 1.4.11 for controls).
 *   - Keyboard focus: a white ring inside a blue one, visible on light and dark photos.
 *
 * @package Thingamablocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

return static function () {
	$focus = '#1e73be';
	$ring  = 'rgba(0, 0, 0, 0.5)';

	$round = array(
		'borderTopLeftRadius'     => '50%',
		'borderTopRightRadius'    => '50%',
		'borderBottomRightRadius' => '50%',
		'borderBottomLeftRadius'  => '50%',
	);

	return array(
		'tmb-compare__layer'          => array(
			'overflow' => 'hidden',
		),
		'tmb-compare__image'          => array(
			'display'    => 'block',
			'width'      => '100%',
			'height'     => '100%',
			'objectFit'  => 'cover',
			'userSelect' => 'none',
		),
		'tmb-compare__label'          => array(
			'position'                => 'absolute',
			'zIndex'                  => '1',
			'top'                     => '1rem',
			'left'                    => '1rem',
			'paddingTop'              => '0.375rem',
			'paddingRight'            => '0.625rem',
			'paddingBottom'           => '0.375rem',
			'paddingLeft'             => '0.625rem',
			'borderTopLeftRadius'     => '0.25rem',
			'borderTopRightRadius'    => '0.25rem',
			'borderBottomRightRadius' => '0.25rem',
			'borderBottomLeftRadius'  => '0.25rem',
			'backgroundColor'         => 'rgba(0, 0, 0, 0.65)',
			'color'                   => '#ffffff',
			'fontSize'                => '0.75rem',
			'fontWeight'              => '600',
			'letterSpacing'           => '0.08em',
			'lineHeight'              => '1',
			'textTransform'           => 'uppercase',
			'pointerEvents'           => 'none',
			'userSelect'              => 'none',
		),
		// Bottom right: visible whichever way the divider moves.
		'tmb-compare__label--after'   => array(
			'top'    => 'auto',
			'left'   => 'auto',
			'right'  => '1rem',
			'bottom' => '1rem',
		),
		// 44px wide, so it's an easy target however thin the line or small the knob.
		'tmb-compare__handle'         => array(
			'display'                                  => 'flex',
			'alignItems'                               => 'center',
			'justifyContent'                           => 'center',
			'width'                                    => '2.75rem',
			'color'                                    => '#222222',
			'&[data-orientation="vertical"]'           => array(
				'width'  => 'auto',
				'height' => '2.75rem',
			),
			'&[data-orientation="vertical"] .tmb-compare__line' => array(
				'top'        => '50%',
				'bottom'     => 'auto',
				'left'       => '0',
				'right'      => '0',
				'width'      => 'auto',
				'height'     => '2px',
				'marginLeft' => '0',
				'marginTop'  => '-1px',
			),
			// The arrows point the way the divider moves.
			'&[data-orientation="vertical"] svg'       => array(
				'transform' => 'rotate(90deg)',
			),
			'&[data-focus-visible] .tmb-compare__knob' => array(
				'outlineWidth'  => '3px',
				'outlineStyle'  => 'solid',
				'outlineColor'  => $focus,
				'outlineOffset' => '4px',
				'boxShadow'     => '0 0 0 4px #ffffff',
			),
			// A handle with no knob shows focus on its line.
			'&[data-focus-visible] .tmb-compare__line:only-child' => array(
				'outlineWidth'  => '3px',
				'outlineStyle'  => 'solid',
				'outlineColor'  => $focus,
				'outlineOffset' => '4px',
				'boxShadow'     => '0 0 0 4px #ffffff',
			),
		),
		// Side to side; the handle's vertical rule turns it for top to bottom.
		'tmb-compare__line'           => array(
			'position'        => 'absolute',
			'top'             => '0',
			'bottom'          => '0',
			'left'            => '50%',
			'width'           => '2px',
			'marginLeft'      => '-1px',
			'backgroundColor' => '#ffffff',
			'boxShadow'       => '0 0 0 1px ' . $ring,
			'pointerEvents'   => 'none',
		),
		'tmb-compare__knob'           => array_merge(
			array(
				'position'        => 'relative',
				'display'         => 'flex',
				'alignItems'      => 'center',
				'justifyContent'  => 'center',
				'flexShrink'      => '0',
				'width'           => '2.75rem',
				'height'          => '2.75rem',
				'backgroundColor' => '#ffffff',
				'boxShadow'       => '0 0 0 2px ' . $ring . ', 0 2px 6px rgba(0, 0, 0, 0.3)',
				'.gb-shape'       => array(
					'display' => 'flex',
				),
				'svg'             => array(
					'width'  => '1.25rem',
					'height' => '1.25rem',
				),
			),
			$round
		),
		'tmb-compare__knob--minimal'  => array(
			'width'  => '1.25rem',
			'height' => '1.25rem',
		),
	);
};
