/**
 * "Before & After part" settings on GenerateBlocks blocks inside a Before &
 * After block, stored as data-compare-part in the block's GenerateBlocks HTML
 * attributes.
 */
import { __ } from '@wordpress/i18n';
import { addFilter } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';
import {
	InspectorControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';

// The layers and the handle are Elements (they hold an image, a label…), but
// an Image on its own works as a layer too.
const PART_BLOCKS = [ 'generateblocks/element', 'generateblocks/media' ];

function helpText( value ) {
	switch ( value ) {
		case 'before':
			return __(
				'The first image. It sets the block’s size, so the after image is cut to match it.',
				'thingamablocks'
			);
		case 'after':
			return __(
				'The second image, laid over the first and revealed up to the handle. Images of the same shape line up best.',
				'thingamablocks'
			);
		case 'handle':
			return __(
				'The divider people drag. It’s a picture of the slider: keyboard and screen reader users get a real slider control automatically. It gets data-dragging while dragged and data-focus-visible with keyboard focus, for styling.',
				'thingamablocks'
			);
	}

	return __( 'What this block is in the comparison.', 'thingamablocks' );
}

const withComparePartControl = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { name, clientId, attributes, setAttributes, isSelected } = props;
		const isPartBlock = PART_BLOCKS.includes( name );

		// Only direct children of the comparison are parts.
		const insideCompare = useSelect(
			( select ) => {
				if ( ! isPartBlock || ! isSelected ) {
					return false;
				}

				const { getBlockRootClientId, getBlockName } =
					select( blockEditorStore );
				const parent = getBlockRootClientId( clientId );

				return (
					!! parent &&
					'thingamablocks/compare' === getBlockName( parent )
				);
			},
			[ clientId, isPartBlock, isSelected ]
		);

		if ( ! insideCompare ) {
			return <BlockEdit { ...props } />;
		}

		const htmlAttributes = attributes.htmlAttributes || {};
		const value = htmlAttributes[ 'data-compare-part' ] || '';

		const onChange = ( next ) => {
			const updated = { ...htmlAttributes };

			if ( next ) {
				updated[ 'data-compare-part' ] = next;
			} else {
				delete updated[ 'data-compare-part' ];
			}

			setAttributes( { htmlAttributes: updated } );
		};

		return (
			<>
				<BlockEdit { ...props } />
				<InspectorControls>
					<PanelBody
						title={ __( 'Before & After part', 'thingamablocks' ) }
					>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'This block is', 'thingamablocks' ) }
							value={ value }
							options={ [
								{
									value: '',
									label: __(
										'Nothing special',
										'thingamablocks'
									),
								},
								{
									value: 'before',
									label: __(
										'Before image',
										'thingamablocks'
									),
								},
								{
									value: 'after',
									label: __(
										'After image',
										'thingamablocks'
									),
								},
								{
									value: 'handle',
									label: __( 'Handle', 'thingamablocks' ),
								},
							] }
							help={ helpText( value ) }
							onChange={ onChange }
						/>
					</PanelBody>
				</InspectorControls>
			</>
		);
	},
	'withComparePartControl'
);

addFilter(
	'editor.BlockEdit',
	'thingamablocks/compare-part-control',
	withComparePartControl
);
