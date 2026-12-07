/**
 * Editor for the Before & After block.
 *
 * A settings-only wrapper: the two layers and the handle are GenerateBlocks
 * blocks inside it. The canvas shows the split at the starting position. The
 * toolbar switches between Before, Split and After, and selecting a block
 * inside one layer shows that layer, so the image underneath is easy to edit.
 */
import { __ } from '@wordpress/i18n';
import {
	BlockControls,
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	Notice,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
	ToolbarButton,
	ToolbarGroup,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- stable in practice; used across core.
	__experimentalToggleGroupControl as ToggleGroupControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- stable in practice; used across core.
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from '@wordpress/components';
import { useMergeRefs } from '@wordpress/compose';
import { useSelect } from '@wordpress/data';
import { useEffect, useRef, useState } from '@wordpress/element';

import VariationPlaceholder from '../shared/variation-placeholder';
import { CanvasContext, CanvasStyle, useCanvas } from '../shared/canvas-style';
import { compareIcon } from './icon';

const PARTS = [ 'before', 'after', 'handle' ];

/*
 * The split in the canvas, matching the inline styles the server writes on
 * the front end (includes/class-thingamablocks-compare-render.php).
 */
const CANVAS_CSS = `
.tmb-compare [data-compare-part="before"]{position:relative;z-index:0}
.tmb-compare [data-compare-part="after"]{position:absolute;top:0;right:0;bottom:0;left:0;z-index:1;clip-path:inset(0 0 0 var(--tmb-compare-position))}
.tmb-compare[data-orientation="vertical"] [data-compare-part="after"]{clip-path:inset(var(--tmb-compare-position) 0 0 0)}
.tmb-compare [data-compare-part="handle"]{position:absolute;z-index:2;top:0;bottom:0;left:var(--tmb-compare-position);transform:translateX(-50%)}
.tmb-compare[data-orientation="vertical"] [data-compare-part="handle"]{top:var(--tmb-compare-position);bottom:auto;left:0;right:0;transform:translateY(-50%)}
`;

/**
 * Which parts the block holds (direct children), and which part the selected
 * block is in.
 *
 * @param {string} clientId Block client ID.
 * @return {{parts: string, selectedPart: string}} Parts (space-separated) and the selected part.
 */
function useParts( clientId ) {
	return useSelect(
		( select ) => {
			const {
				getBlocks,
				getSelectedBlockClientId,
				getBlockParents,
				getBlock,
			} = select( blockEditorStore );
			const children = getBlocks( clientId );
			const partOfBlock = ( block ) =>
				block?.attributes?.htmlAttributes?.[ 'data-compare-part' ] ||
				'';
			const found = children.map( partOfBlock ).filter( Boolean );

			let selectedPart = '';
			const selected = getSelectedBlockClientId();

			if ( selected ) {
				const chain = [ ...getBlockParents( selected ), selected ];
				const index = chain.indexOf( clientId );

				if ( index > -1 && chain[ index + 1 ] ) {
					selectedPart = partOfBlock(
						getBlock( chain[ index + 1 ] )
					);
				}
			}

			return {
				parts: [ ...new Set( found ) ].sort().join( ' ' ),
				selectedPart,
			};
		},
		[ clientId ]
	);
}

function ComparisonSettings( { attributes, setAttributes } ) {
	const { startPosition, orientation, interaction, hint } = attributes;

	return (
		<PanelBody title={ __( 'Comparison', 'thingamablocks' ) }>
			<RangeControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Starting position', 'thingamablocks' ) }
				help={ __(
					'Where the divider starts, as a percentage. 50 shows half of each image.',
					'thingamablocks'
				) }
				min={ 0 }
				max={ 100 }
				value={ startPosition }
				onChange={ ( value ) =>
					setAttributes( {
						startPosition: undefined === value ? 50 : value,
					} )
				}
			/>
			<div className="tmb-compare-control">
				<ToggleGroupControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					isBlock
					label={ __( 'Direction', 'thingamablocks' ) }
					value={ orientation }
					onChange={ ( value ) =>
						setAttributes( { orientation: value } )
					}
				>
					<ToggleGroupControlOption
						value="horizontal"
						label={ __( 'Side to side', 'thingamablocks' ) }
					/>
					<ToggleGroupControlOption
						value="vertical"
						label={ __( 'Top to bottom', 'thingamablocks' ) }
					/>
				</ToggleGroupControl>
			</div>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'How it moves', 'thingamablocks' ) }
				value={ interaction }
				options={ [
					{
						value: 'handle',
						label: __( 'Drag the handle', 'thingamablocks' ),
					},
					{
						value: 'anywhere',
						label: __( 'Drag anywhere', 'thingamablocks' ),
					},
					{
						value: 'hover',
						label: __( 'Follow the mouse', 'thingamablocks' ),
					},
				] }
				help={
					{
						handle: __(
							'Drag the handle, or tap the image to jump there. Swiping across the image still scrolls, so it’s the one to use inside a carousel or scrolling row.',
							'thingamablocks'
						),
						anywhere: __(
							'Drag anywhere on the image. Best for a single, large comparison; inside a carousel the drag and the carousel’s swipe compete.',
							'thingamablocks'
						),
						hover: __(
							'With a mouse, the divider follows the pointer. On touch screens people drag the handle or tap the image.',
							'thingamablocks'
						),
					}[ interaction ]
				}
				onChange={ ( value ) =>
					setAttributes( { interaction: value } )
				}
			/>
			<div className="tmb-compare-control">
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __( 'Hint animation', 'thingamablocks' ) }
					help={ __(
						'A quick nudge of the divider the first time it scrolls into view, so people see that it moves. Skipped for visitors who prefer reduced motion.',
						'thingamablocks'
					) }
					checked={ hint }
					onChange={ ( value ) => setAttributes( { hint: value } ) }
				/>
			</div>
		</PanelBody>
	);
}

function AccessibilitySettings( { attributes, setAttributes } ) {
	return (
		<PanelBody
			title={ __( 'Accessibility', 'thingamablocks' ) }
			initialOpen={ false }
		>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Label', 'thingamablocks' ) }
				help={ __(
					'What screen readers call the slider, e.g. “Living room, before and after staging”. Empty: “Before and after comparison”.',
					'thingamablocks'
				) }
				value={ attributes.ariaLabel }
				onChange={ ( value ) => setAttributes( { ariaLabel: value } ) }
			/>
			<div className="tmb-compare-control">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'First image is called', 'thingamablocks' ) }
					placeholder={ __( 'Before', 'thingamablocks' ) }
					value={ attributes.beforeLabel }
					onChange={ ( value ) =>
						setAttributes( { beforeLabel: value } )
					}
				/>
			</div>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Second image is called', 'thingamablocks' ) }
				placeholder={ __( 'After', 'thingamablocks' ) }
				help={ __(
					'Screen readers say the position with these names, e.g. “Before 60%, after 40%”. Change them for other comparisons, e.g. Day and Night.',
					'thingamablocks'
				) }
				value={ attributes.afterLabel }
				onChange={ ( value ) => setAttributes( { afterLabel: value } ) }
			/>
		</PanelBody>
	);
}

function CompareEdit( { attributes, setAttributes, clientId } ) {
	const { startPosition, orientation } = attributes;
	const [ view, setView ] = useState( 'split' );
	const [ canvas, canvasRef ] = useCanvas();
	const wrapperRef = useRef();
	const { parts, selectedPart } = useParts( clientId );

	// Selecting something inside a layer shows that layer.
	useEffect( () => {
		if ( 'before' === selectedPart || 'after' === selectedPart ) {
			setView( selectedPart );
		}
	}, [ selectedPart ] );

	/*
	 * On the front end the server marks each part with the direction (the
	 * handle's Global Style turns its arrows and line for top to bottom).
	 * Mirror that in the canvas.
	 */
	useEffect( () => {
		const wrapper = wrapperRef.current;

		wrapper
			?.querySelectorAll( '[data-compare-part]' )
			.forEach( ( part ) =>
				part.setAttribute( 'data-orientation', orientation )
			);
	}, [ orientation, parts ] );

	const position = { before: 100, after: 0 }[ view ] ?? startPosition;

	const blockProps = useBlockProps( {
		ref: useMergeRefs( [ wrapperRef, canvasRef ] ),
		className: 'tmb-compare',
		'data-orientation': orientation,
		style: {
			'--tmb-compare-position': `${ position }%`,
			position: 'relative',
			overflow: 'hidden',
			isolation: 'isolate',
		},
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps );
	const missing = PARTS.filter( ( part ) => ! parts.includes( part ) );

	const viewButton = ( value, label ) => (
		<ToolbarButton
			isPressed={ view === value }
			onClick={ () => setView( value ) }
		>
			{ label }
		</ToolbarButton>
	);

	return (
		<CanvasContext.Provider value={ canvas }>
			<CanvasStyle data-tmb="compare">{ CANVAS_CSS }</CanvasStyle>
			<BlockControls>
				<ToolbarGroup label={ __( 'Show', 'thingamablocks' ) }>
					{ viewButton( 'before', __( 'Before', 'thingamablocks' ) ) }
					{ viewButton( 'split', __( 'Split', 'thingamablocks' ) ) }
					{ viewButton( 'after', __( 'After', 'thingamablocks' ) ) }
				</ToolbarGroup>
			</BlockControls>

			<InspectorControls>
				{ missing.length > 0 && (
					<div className="tmb-compare-notice">
						<Notice status="warning" isDismissible={ false }>
							{ missing.includes( 'handle' ) &&
							missing.length === 1
								? __(
										'There’s no handle. The comparison still works with the keyboard and by tapping, but people can’t see where to drag. Add a GenerateBlocks Element and set its “Before & After part” to “Handle”.',
										'thingamablocks'
								  )
								: __(
										'Nothing to compare yet. The block needs a GenerateBlocks block set as the “Before image” and one as the “After image” (Before & After part panel).',
										'thingamablocks'
								  ) }
						</Notice>
					</div>
				) }
				<ComparisonSettings
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
				<AccessibilitySettings
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
			</InspectorControls>

			<div { ...innerBlocksProps } />
		</CanvasContext.Provider>
	);
}

export default function Edit( props ) {
	const hasInnerBlocks = useSelect(
		( select ) =>
			select( blockEditorStore ).getBlockCount( props.clientId ) > 0,
		[ props.clientId ]
	);

	return hasInnerBlocks ? (
		<CompareEdit { ...props } />
	) : (
		<VariationPlaceholder
			{ ...props }
			blockName="thingamablocks/compare"
			icon={ compareIcon }
			label={ __( 'Before & After', 'thingamablocks' ) }
			instructions={ __(
				'Choose a starting layout, then pick your two images. Everything inside is a GenerateBlocks block, so you can restyle the labels and handle.',
				'thingamablocks'
			) }
		/>
	);
}
