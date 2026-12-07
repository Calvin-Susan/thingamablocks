/**
 * Before & After block for GenerateBlocks.
 */
import { __ } from '@wordpress/i18n';
import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';

import metadata from './block.json';
import Edit from './edit';
import { compareIcon } from './icon';
import { variations } from './templates';
import { toBlockObjects } from '../shared/gb';
import './parts';
import './editor.scss';

registerBlockType( metadata.name, {
	icon: compareIcon,
	edit: Edit,
	// The wrapper and its slider control are rendered in PHP; only the inner
	// GenerateBlocks blocks are saved.
	save: () => <InnerBlocks.Content />,
	variations,
	// In List View, show the direction: "Before & After · Top to bottom".
	__experimentalLabel: ( attributes, { context } ) => {
		if ( 'list-view' !== context ) {
			return undefined;
		}

		return `${ __( 'Before & After', 'thingamablocks' ) } · ${
			'vertical' === attributes.orientation
				? __( 'Top to bottom', 'thingamablocks' )
				: __( 'Side to side', 'thingamablocks' )
		}`;
	},
	example: {
		innerBlocks: toBlockObjects( variations[ 0 ].innerBlocks ),
	},
} );
