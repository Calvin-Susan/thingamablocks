<?php
/**
 * Helpers for the local test site's demo sections (playground/demo/*.php),
 * which the Playground blueprint renders into the "Thingamablocks demo" page.
 * Not part of the plugin.
 *
 * @package Thingamablocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'thingamablocks_pattern_json_string' ) ) {
	/**
	 * Encode a string for use inside a JSON string in a block comment, without the
	 * surrounding quotes. Used by the pattern files for translated attribute values
	 * (e.g. "ariaLabel"). JSON_HEX_TAG / JSON_HEX_AMP keep "<", ">" and "&" from
	 * breaking out of the block comment.
	 *
	 * @param string $text Text to encode.
	 * @return string
	 */
	function thingamablocks_pattern_json_string( $text ) {
		$json = substr( (string) wp_json_encode( (string) $text, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE ), 1, -1 );

		// As serialize_block_attributes() does: "--" would end the block comment early.
		return str_replace( '--', '\u002d\u002d', $json );
	}
}

if ( ! function_exists( 'thingamablocks_demo_photo' ) ) {
	/**
	 * The test photo (tests/e2e/fixtures/photo.png) in the Media Library, added
	 * once. Used by the Before & After demo section.
	 *
	 * @return array{id: int, url: string}
	 */
	function thingamablocks_demo_photo() {
		$found = get_posts(
			array(
				'post_type'   => 'attachment',
				'post_status' => 'inherit',
				'name'        => 'tmb-demo-photo',
				'numberposts' => 1,
				'fields'      => 'ids',
			)
		);

		if ( $found ) {
			return array(
				'id'  => (int) $found[0],
				'url' => (string) wp_get_attachment_url( $found[0] ),
			);
		}

		$upload = wp_upload_bits( 'tmb-demo-photo.png', null, (string) file_get_contents( dirname( __DIR__, 2 ) . '/tests/e2e/fixtures/photo.png' ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local test fixture.

		if ( ! empty( $upload['error'] ) ) {
			return array(
				'id'  => 0,
				'url' => '',
			);
		}

		$id = wp_insert_attachment(
			array(
				'post_title'     => 'tmb-demo-photo',
				'post_name'      => 'tmb-demo-photo',
				'post_mime_type' => 'image/png',
				'post_status'    => 'inherit',
			),
			$upload['file']
		);

		return array(
			'id'  => (int) $id,
			'url' => (string) $upload['url'],
		);
	}
}
