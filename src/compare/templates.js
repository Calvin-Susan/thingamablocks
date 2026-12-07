/**
 * Starting layouts for the Before & After block, offered as block variations.
 *
 * Everything visible is a real GenerateBlocks block:
 *   data-compare-part="before"  an Element holding the before Image (+ label)
 *   data-compare-part="after"   an Element holding the after Image (+ label)
 *   data-compare-part="handle"  an Element: the divider, with a knob inside
 *
 * The before layer sets the block's size; the after layer is laid over it and
 * cut away to the divider. The server writes those positions inline, so they
 * survive any restyling. The look comes from GenerateBlocks Pro Global Styles
 * the plugin creates (includes/global-styles/compare.php): tmb-compare__image,
 * tmb-compare__label, tmb-compare__handle, tmb-compare__knob…
 *
 * Labels sit inside their own layer, so each one slides out of view with its
 * image. The before label is top left and the after label bottom right, so
 * both stay visible side by side and top to bottom.
 */
import { __ } from '@wordpress/i18n';

import { nameBlocks } from '../shared/gb';
import { variationIcons } from './icon';

const classes = ( part, modifier ) => {
	const base = `tmb-compare__${ part }`;

	return modifier ? [ base, `${ base }--${ modifier }` ] : [ base ];
};

const image = () => [
	'generateblocks/media',
	{ tagName: 'img', globalClasses: classes( 'image' ) },
];

const label = ( content, modifier ) => [
	'generateblocks/text',
	{ tagName: 'span', content, globalClasses: classes( 'label', modifier ) },
];

const layer = ( part, withLabel ) => [
	'generateblocks/element',
	{
		tagName: 'div',
		htmlAttributes: { 'data-compare-part': part },
		globalClasses: classes( 'layer' ),
	},
	[
		image(),
		...( withLabel
			? [
					'before' === part
						? label( __( 'Before', 'thingamablocks' ), 'before' )
						: label( __( 'After', 'thingamablocks' ), 'after' ),
			  ]
			: [] ),
	],
];

// Left/right arrows; turned a quarter for top-to-bottom comparisons by the
// handle's Global Style, so the same knob works both ways.
const arrows =
	'<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M9.6 6.2 3.8 12l5.8 5.8 1.6-1.6L7 12l4.2-4.2Zm4.8 0-1.6 1.6L17 12l-4.2 4.2 1.6 1.6 5.8-5.8Z"></path></svg>';

const line = () => [
	'generateblocks/element',
	{ tagName: 'div', globalClasses: classes( 'line' ) },
];

const knob = ( style ) => [
	'generateblocks/element',
	{
		tagName: 'div',
		globalClasses: classes( 'knob', 'minimal' === style ? 'minimal' : '' ),
	},
	'minimal' === style ? [] : [ [ 'generateblocks/shape', { html: arrows } ] ],
];

/**
 * The handle: a line the full height of the image, and (optionally) a knob
 * centred on it. The handle itself is wider than the line, so it's an easy
 * target (44px) even with a thin line or a small knob.
 *
 * @param {string} [modifier] Handle modifier.
 * @param {string} [style]    Knob: "arrows", "minimal" or none.
 * @return {Array} Block template.
 */
const handle = ( modifier, style ) => [
	'generateblocks/element',
	{
		tagName: 'div',
		htmlAttributes: { 'data-compare-part': 'handle' },
		globalClasses: classes( 'handle', modifier ),
	},
	style ? [ line(), knob( style ) ] : [ line() ],
];

const layouts = [
	{
		name: 'classic',
		title: __( 'Classic', 'thingamablocks' ),
		description: __(
			'A round handle with arrows, and Before/After labels on the images.',
			'thingamablocks'
		),
		icon: variationIcons.classic,
		isDefault: true,
		attributes: { orientation: 'horizontal', interaction: 'handle' },
		innerBlocks: [
			layer( 'before', true ),
			layer( 'after', true ),
			handle( '', 'arrows' ),
		],
		scope: [ 'block' ],
	},
	{
		name: 'minimal',
		title: __( 'Minimal line', 'thingamablocks' ),
		description: __(
			'A thin line with a small handle, and no labels.',
			'thingamablocks'
		),
		icon: variationIcons.minimal,
		attributes: { orientation: 'horizontal', interaction: 'handle' },
		innerBlocks: [
			layer( 'before', false ),
			layer( 'after', false ),
			handle( '', 'minimal' ),
		],
		scope: [ 'block' ],
	},
	{
		name: 'vertical',
		title: __( 'Top to bottom', 'thingamablocks' ),
		description: __(
			'The divider moves up and down: before on top, after below.',
			'thingamablocks'
		),
		icon: variationIcons.vertical,
		attributes: { orientation: 'vertical', interaction: 'handle' },
		innerBlocks: [
			layer( 'before', true ),
			layer( 'after', true ),
			handle( '', 'arrows' ),
		],
		scope: [ 'block' ],
	},
	{
		name: 'hover',
		title: __( 'Hover reveal', 'thingamablocks' ),
		description: __(
			'A plain line that follows the mouse. On phones, drag it.',
			'thingamablocks'
		),
		icon: variationIcons.hover,
		attributes: {
			orientation: 'horizontal',
			interaction: 'hover',
			hint: false,
		},
		innerBlocks: [
			layer( 'before', true ),
			layer( 'after', true ),
			handle(),
		],
		scope: [ 'block' ],
	},
];

// Names shown in List View.
const blockName = ( attributes, blockType ) => {
	const part = attributes.htmlAttributes?.[ 'data-compare-part' ];

	if ( 'before' === part ) {
		return __( 'Before', 'thingamablocks' );
	}

	if ( 'after' === part ) {
		return __( 'After', 'thingamablocks' );
	}

	if ( 'handle' === part ) {
		return __( 'Handle', 'thingamablocks' );
	}

	const classList = attributes.globalClasses || [];

	if ( classList.includes( 'tmb-compare__line' ) ) {
		return __( 'Line', 'thingamablocks' );
	}

	if ( classList.includes( 'tmb-compare__knob' ) ) {
		return __( 'Knob', 'thingamablocks' );
	}

	if ( classList.includes( 'tmb-compare__label' ) ) {
		return __( 'Label', 'thingamablocks' );
	}

	if ( 'generateblocks/media' === blockType ) {
		return __( 'Image', 'thingamablocks' );
	}

	if ( 'generateblocks/shape' === blockType ) {
		return __( 'Arrows', 'thingamablocks' );
	}

	return '';
};

export const variations = layouts.map( ( layout ) => ( {
	...layout,
	innerBlocks: nameBlocks( layout.innerBlocks, blockName ),
} ) );
