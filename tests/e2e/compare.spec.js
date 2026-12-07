/**
 * The Before & After block: the server's markup (split already in place, the
 * slider control), loading, keyboard, dragging, tapping, swiping, hover, top
 * to bottom, the hint and reduced motion, forged settings, and the editor
 * (layouts, the part panel, the Before/Split/After view).
 */
const { test, expect } = require( '@playwright/test' );
const {
	testPage,
	testImage,
	newPost,
	pluginAssets,
	invalidBlocks,
} = require( './utils' );

/**
 * Block markup for a Before & After layout, made by the editor (so
 * GenerateBlocks has given each block its ID), with the test photo in both
 * layers.
 *
 * @param {import('@playwright/test').Page} page         Page.
 * @param {string}                          layout       Variation name.
 * @param {Object}                          [attributes] Block attributes to set.
 * @return {Promise<string>} Markup.
 */
async function compareMarkup( page, layout = 'classic', attributes = {} ) {
	const photo = await testImage( page );

	await newPost( page );

	return page.evaluate(
		async ( { name, attrs, image } ) => {
			const {
				createBlock,
				getBlockVariations,
				createBlocksFromInnerBlocksTemplate,
				serialize,
			} = window.wp.blocks;
			const variation = getBlockVariations(
				'thingamablocks/compare',
				'block'
			).find( ( item ) => item.name === name );
			const inner = createBlocksFromInnerBlocksTemplate(
				variation.innerBlocks
			);

			// Both layers get the photo; the alt says which is which.
			inner.forEach( ( layer ) => {
				const part =
					layer.attributes.htmlAttributes?.[ 'data-compare-part' ];

				layer.innerBlocks
					.filter(
						( child ) => 'generateblocks/media' === child.name
					)
					.forEach( ( media ) => {
						media.attributes.mediaId = image.id;
						media.attributes.htmlAttributes = {
							src: image.url,
							alt: `${ part } photo`,
							width: '400',
							height: '300',
						};
					} );
			} );

			const block = createBlock(
				'thingamablocks/compare',
				{ ...variation.attributes, ...attrs },
				inner
			);
			const { dispatch, select } = window.wp.data;

			dispatch( 'core/block-editor' ).insertBlocks( block );

			const ready = ( blocks ) =>
				blocks.every(
					( item ) =>
						item.attributes.uniqueId && ready( item.innerBlocks )
				);

			await new Promise( ( resolve ) => {
				const check = () =>
					ready(
						select( 'core/block-editor' ).getBlock( block.clientId )
							.innerBlocks
					)
						? resolve()
						: setTimeout( check, 100 );
				check();
			} );

			return serialize( [
				select( 'core/block-editor' ).getBlock( block.clientId ),
			] );
		},
		{ name: layout, attrs: attributes, image: photo }
	);
}

// The divider's position, from the CSS variable.
const position = ( locator ) =>
	locator.evaluate( ( element ) =>
		parseFloat( element.style.getPropertyValue( '--tmb-compare-position' ) )
	);

// Room above, so the block isn't at the very top (and the hint has to wait
// until it's scrolled to).
const spacer =
	'<!-- wp:generateblocks/element {"uniqueId":"cmpspace","tagName":"div","styles":{"height":"120vh"},"css":".gb-element-cmpspace{height:120vh}"} --><div class="gb-element-cmpspace"></div><!-- /wp:generateblocks/element -->';

test.describe( 'Before & After', () => {
	test.describe.configure( { mode: 'serial' } );

	const site = {};

	test.beforeAll( async ( { browser } ) => {
		const page = await browser.newPage();

		site.classic = await testPage(
			page,
			'tmb-test-compare',
			await compareMarkup( page, 'classic', {
				ariaLabel: 'Living room, before and after',
				hint: false,
			} )
		);
		site.anywhere = await testPage(
			page,
			'tmb-test-compare-anywhere',
			await compareMarkup( page, 'minimal', {
				interaction: 'anywhere',
				hint: false,
				startPosition: 30,
			} )
		);
		site.hover = await testPage(
			page,
			'tmb-test-compare-hover',
			await compareMarkup( page, 'hover' )
		);
		site.vertical = await testPage(
			page,
			'tmb-test-compare-vertical',
			await compareMarkup( page, 'vertical', {
				hint: false,
				beforeLabel: 'Day',
				afterLabel: 'Night',
			} )
		);
		site.hint = await testPage(
			page,
			'tmb-test-compare-hint',
			spacer + ( await compareMarkup( page, 'classic' ) )
		);

		// Two comparisons in a sideways-scrolling row, like a carousel.
		const row = ( inner ) =>
			'<!-- wp:generateblocks/element {"uniqueId":"cmprow01","tagName":"div","styles":{"display":"flex","overflowX":"auto","columnGap":"1rem"},"css":".gb-element-cmprow01{column-gap:1rem;display:flex;overflow-x:auto}.gb-element-cmprow01 > *{flex:0 0 80%}"} --><div class="gb-element-cmprow01">' +
			inner +
			'</div><!-- /wp:generateblocks/element -->';
		site.row = await testPage(
			page,
			'tmb-test-compare-row',
			row(
				( await compareMarkup( page, 'classic', { hint: false } ) ) +
					( await compareMarkup( page, 'classic', { hint: false } ) )
			)
		);

		// Forged attributes, as a Contributor could save them.
		site.forged = await testPage(
			page,
			'tmb-test-compare-forged',
			( await compareMarkup( page, 'classic', { hint: false } ) ).replace(
				'<!-- wp:thingamablocks/compare {',
				'<!-- wp:thingamablocks/compare {"startPosition":999,"orientation":"diagonal","interaction":"evil","beforeLabel":"\\u003cimg src=x onerror=alert(1)\\u003eBefore","ariaLabel":"\\u003cscript\\u003ealert(1)\\u003c/script\\u003eName",'
			)
		);

		// Only a before layer: nothing to compare, so no control.
		site.missing = await testPage(
			page,
			'tmb-test-compare-missing',
			( await compareMarkup( page, 'minimal', { hint: false } ) )
				.replace(
					/"data-compare-part":"after"/g,
					'"data-compare-part":"x"'
				)
				.replace(
					/data-compare-part="after"/g,
					'data-compare-part="x"'
				)
		);

		await page.close();
	} );

	test( 'the server lays out the split and adds the slider control', async ( {
		browser,
	} ) => {
		// Without JavaScript: what the server sent.
		const context = await browser.newContext( {
			javaScriptEnabled: false,
		} );
		const page = await context.newPage();

		await page.goto( site.classic );

		const wrapper = page.locator( '.tmb-compare' );
		const after = wrapper.locator( '[data-compare-part="after"]' );
		const handle = wrapper.locator( '[data-compare-part="handle"]' );
		const range = wrapper.locator( 'input.tmb-compare__range' );

		await expect( wrapper ).toHaveAttribute(
			'data-orientation',
			'horizontal'
		);
		expect( await position( wrapper ) ).toBe( 50 );
		await expect( after ).toHaveAttribute(
			'style',
			/clip-path:inset\(0 0 0 var\(--tmb-compare-position\)\)/
		);
		await expect( handle ).toHaveAttribute( 'aria-hidden', 'true' );
		await expect( handle ).toHaveAttribute(
			'style',
			/left:var\(--tmb-compare-position\)/
		);

		// The control: hidden until the script can make it work.
		await expect( range ).toHaveAttribute( 'hidden', /.*/ );
		await expect( range ).toHaveAttribute(
			'aria-label',
			'Living room, before and after'
		);
		await expect( range ).toHaveAttribute(
			'aria-valuetext',
			'Before 50%, After 50%'
		);
		await expect( range ).toHaveAttribute( 'dir', 'ltr' );

		// The after layer really is cut at half the width.
		const box = await wrapper.boundingBox();
		const visible = await after.evaluate( ( element ) => {
			const rect = element.getBoundingClientRect();
			// The first visible column: elementFromPoint along the middle.
			for ( let x = rect.left + 1; x < rect.right; x += 2 ) {
				const hit = document.elementFromPoint(
					x,
					rect.top + rect.height / 2
				);

				if ( element.contains( hit ) ) {
					return x - rect.left;
				}
			}

			return -1;
		} );

		expect( Math.abs( visible - box.width / 2 ) ).toBeLessThan( 30 );

		// Images can't be dragged off as files while moving the handle.
		await expect( wrapper.locator( 'img' ).first() ).toHaveAttribute(
			'draggable',
			'false'
		);

		await context.close();
	} );

	test( 'loads its small script, and no stylesheet', async ( { page } ) => {
		const { files, inline } = await pluginAssets( page, site.classic );

		expect( files ).toContainEqual(
			expect.stringMatching( 'build/compare/view.js' )
		);
		expect( files.filter( ( file ) => file.endsWith( '.css' ) ) ).toEqual(
			[]
		);
		expect(
			files.filter( ( file ) => /\/(index|editor)\.js$/.test( file ) )
		).toEqual( [] );
		// The script's own <script id=…-js src=…> tag aside, nothing printed inline.
		expect( inline.filter( ( name ) => ! name.endsWith( '-js' ) ) ).toEqual(
			[]
		);
	} );

	test( 'keyboard: the arrow keys, Home and End move the divider', async ( {
		page,
	} ) => {
		await page.goto( site.classic );

		const wrapper = page.locator( '.tmb-compare' );
		const range = wrapper.getByRole( 'slider', {
			name: 'Living room, before and after',
		} );
		const handle = wrapper.locator( '[data-compare-part="handle"]' );

		await expect( range ).not.toHaveAttribute( 'hidden', /.*/ );

		// Tab reaches it (it's the block's only stop).
		await page.keyboard.press( 'Tab' );
		for (
			let i = 0;
			i < 30 &&
			! ( await range.evaluate(
				( el ) => el === document.activeElement
			) );
			i++
		) {
			await page.keyboard.press( 'Tab' );
		}
		await expect( range ).toBeFocused();
		await expect( handle ).toHaveAttribute( 'data-focus-visible', '' );

		await page.keyboard.press( 'ArrowRight' );
		await expect.poll( () => position( wrapper ) ).toBe( 51 );
		await expect( range ).toHaveAttribute(
			'aria-valuetext',
			'Before 51%, After 49%'
		);

		await page.keyboard.press( 'ArrowLeft' );
		await page.keyboard.press( 'ArrowLeft' );
		await expect.poll( () => position( wrapper ) ).toBe( 49 );

		await page.keyboard.press( 'End' );
		await expect.poll( () => position( wrapper ) ).toBe( 100 );

		await page.keyboard.press( 'Home' );
		await expect.poll( () => position( wrapper ) ).toBe( 0 );
		await expect( range ).toHaveAttribute(
			'aria-valuetext',
			'Before 0%, After 100%'
		);

		// Focus moves away: the handle stops showing it.
		await range.blur();
		await expect( handle ).not.toHaveAttribute( 'data-focus-visible', '' );
	} );

	test( 'dragging the handle moves the divider, and nothing outside sees the drag', async ( {
		page,
	} ) => {
		await page.goto( site.classic );

		const wrapper = page.locator( '.tmb-compare' );
		const handle = wrapper.locator( '[data-compare-part="handle"]' );
		const box = await wrapper.boundingBox();
		const knob = await handle.boundingBox();

		// A carousel would listen for pointerdown higher up.
		await page.evaluate( () => {
			window.tmbOutside = 0;
			document.body.addEventListener(
				'pointerdown',
				() => window.tmbOutside++
			);
		} );

		await page.mouse.move(
			knob.x + knob.width / 2,
			knob.y + knob.height / 2
		);
		await page.mouse.down();
		await expect( wrapper ).toHaveAttribute( 'data-dragging', '' );
		await page.mouse.move(
			box.x + box.width * 0.25,
			box.y + box.height / 2,
			{ steps: 8 }
		);
		await page.mouse.up();

		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 25, 0 );
		await expect( wrapper ).not.toHaveAttribute( 'data-dragging', '' );
		expect( await page.evaluate( () => window.tmbOutside ) ).toBe( 0 );

		// The keyboard carries on from where the drag ended, with no focus ring shown.
		await expect(
			wrapper.locator( 'input.tmb-compare__range' )
		).toBeFocused();
	} );

	test( 'a tap on the image jumps there; a swipe across it doesn’t', async ( {
		browser,
	} ) => {
		const context = await browser.newContext( { reducedMotion: 'reduce' } );
		const page = await context.newPage();

		await page.goto( site.classic );

		const wrapper = page.locator( '.tmb-compare' );
		const box = await wrapper.boundingBox();
		const y = box.y + box.height * 0.7;

		await page.mouse.click( box.x + box.width * 0.8, y );
		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 80, 0 );

		// A sideways swipe that starts on the image: not a tap, so no jump.
		await page.mouse.move( box.x + box.width * 0.2, y );
		await page.mouse.down();
		await page.mouse.move( box.x + box.width * 0.6, y, { steps: 6 } );
		await page.mouse.up();
		await page.waitForTimeout( 300 );

		expect( await position( wrapper ) ).toBeCloseTo( 80, 0 );

		await context.close();
	} );

	test( 'touch: a swipe on the image scrolls the row, the handle drags, a tap jumps', async ( {
		browser,
	} ) => {
		const context = await browser.newContext( {
			hasTouch: true,
			isMobile: true,
			viewport: { width: 390, height: 844 },
			reducedMotion: 'reduce',
		} );
		const page = await context.newPage();
		const cdp = await context.newCDPSession( page );
		const touch = async ( type, x, y ) =>
			cdp.send( 'Input.dispatchTouchEvent', {
				type,
				touchPoints: 'touchEnd' === type ? [] : [ { x, y } ],
			} );
		const swipe = async ( from, to ) => {
			await touch( 'touchStart', from.x, from.y );
			for ( let step = 1; step <= 10; step++ ) {
				await touch(
					'touchMove',
					from.x + ( ( to.x - from.x ) * step ) / 10,
					from.y + ( ( to.y - from.y ) * step ) / 10
				);
			}
			await touch( 'touchEnd' );
		};

		await page.goto( site.row );

		const scroller = page.locator( '.gb-element-cmprow01' );
		const wrapper = page.locator( '.tmb-compare' ).first();

		await wrapper.scrollIntoViewIfNeeded();

		let box = await wrapper.boundingBox();
		const y = box.y + box.height * 0.75;

		// A swipe across the image (away from the handle) scrolls the row.
		await swipe(
			{ x: box.x + box.width * 0.85, y },
			{ x: box.x + box.width * 0.15, y }
		);
		await expect
			.poll( () =>
				scroller.evaluate( ( element ) => element.scrollLeft )
			)
			.toBeGreaterThan( 20 );
		expect( await position( wrapper ) ).toBe( 50 );

		// Back to the start, once any fling has finished.
		await page.waitForTimeout( 1000 );
		await scroller.evaluate( ( element ) => element.scrollTo( 0, 0 ) );
		await expect
			.poll( () =>
				scroller.evaluate( ( element ) => element.scrollLeft )
			)
			.toBe( 0 );
		box = await wrapper.boundingBox();

		// Dragging the handle moves the divider, not the row.
		const knob = await wrapper
			.locator( '[data-compare-part="handle"]' )
			.boundingBox();
		await swipe(
			{ x: knob.x + knob.width / 2, y: knob.y + knob.height / 2 },
			{ x: box.x + box.width * 0.3, y: knob.y + knob.height / 2 }
		);
		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 30, 0 );
		expect(
			await scroller.evaluate( ( element ) => element.scrollLeft )
		).toBe( 0 );

		// A tap jumps.
		await page.touchscreen.tap( box.x + box.width * 0.7, y );
		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 70, 0 );

		// "Drag anywhere": a tap jumps too (a single-pointer alternative to
		// dragging, WCAG 2.5.7), without taking focus.
		await page.goto( site.anywhere );

		const anywhere = page.locator( '.tmb-compare' );
		const area = await anywhere.boundingBox();

		await page.touchscreen.tap(
			area.x + area.width * 0.8,
			area.y + area.height / 2
		);
		await expect.poll( () => position( anywhere ) ).toBeCloseTo( 80, 0 );
		await expect(
			anywhere.locator( 'input.tmb-compare__range' )
		).not.toBeFocused();

		await context.close();
	} );

	test( '“Drag anywhere” follows a drag that starts on the image', async ( {
		page,
	} ) => {
		await page.goto( site.anywhere );

		const wrapper = page.locator( '.tmb-compare' );
		const box = await wrapper.boundingBox();
		const y = box.y + box.height / 2;

		expect( await position( wrapper ) ).toBe( 30 );
		await expect( wrapper ).toHaveAttribute(
			'style',
			/touch-action:pan-y/
		);

		await page.mouse.move( box.x + box.width * 0.6, y );
		await page.mouse.down();
		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 60, 0 );
		await page.mouse.move( box.x + box.width * 0.9, y, { steps: 5 } );
		await page.mouse.up();
		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 90, 0 );
	} );

	test( '“Follow the mouse” tracks the pointer', async ( { page } ) => {
		await page.goto( site.hover );

		const wrapper = page.locator( '.tmb-compare' );
		const box = await wrapper.boundingBox();

		await page.mouse.move( box.x + box.width * 0.2, box.y + 20 );
		await page.mouse.move( box.x + box.width * 0.35, box.y + 40, {
			steps: 4,
		} );
		await expect.poll( () => position( wrapper ) ).toBeCloseTo( 35, 0 );
	} );

	test( 'top to bottom: cut, handle and arrow keys follow the direction', async ( {
		page,
	} ) => {
		await page.goto( site.vertical );

		const wrapper = page.locator( '.tmb-compare' );
		const range = wrapper.locator( 'input.tmb-compare__range' );

		await expect(
			wrapper.locator( '[data-compare-part="after"]' )
		).toHaveAttribute(
			'style',
			/clip-path:inset\(var\(--tmb-compare-position\) 0 0 0\)/
		);
		await expect(
			wrapper.locator( '[data-compare-part="handle"]' )
		).toHaveAttribute( 'data-orientation', 'vertical' );
		await expect( range ).toHaveAttribute( 'aria-orientation', 'vertical' );
		await expect( range ).toHaveAttribute(
			'aria-valuetext',
			'Day 50%, Night 50%'
		);

		await range.focus();
		await page.keyboard.press( 'ArrowDown' );
		await page.keyboard.press( 'ArrowDown' );
		await expect.poll( () => position( wrapper ) ).toBe( 52 );
		await page.keyboard.press( 'ArrowUp' );
		await expect.poll( () => position( wrapper ) ).toBe( 51 );
		await expect( range ).toHaveAttribute(
			'aria-valuetext',
			'Day 51%, Night 49%'
		);

		// The value is the bottom image's share, so "up" means up for
		// everything that raises it (Page Up, a screen reader's swipe up).
		await expect( range ).toHaveValue( '49' );
		await page.keyboard.press( 'PageUp' );
		await expect.poll( () => position( wrapper ) ).toBeLessThan( 51 );
		await page.keyboard.press( 'End' );
		await expect.poll( () => position( wrapper ) ).toBe( 0 );
	} );

	test( 'the hint nudges the divider once in view, and never with reduced motion', async ( {
		browser,
	} ) => {
		for ( const reducedMotion of [ 'no-preference', 'reduce' ] ) {
			const context = await browser.newContext( { reducedMotion } );
			const page = await context.newPage();

			await page.goto( site.hint );

			const wrapper = page.locator( '.tmb-compare' );

			// Out of view: nothing happens yet.
			await page.waitForTimeout( 600 );
			expect( await position( wrapper ) ).toBe( 50 );

			await page.evaluate( () => {
				window.tmbSeen = new Set();
				const element = document.querySelector( '.tmb-compare' );
				new MutationObserver( () =>
					window.tmbSeen.add(
						element.style.getPropertyValue(
							'--tmb-compare-position'
						)
					)
				).observe( element, {
					attributes: true,
					attributeFilter: [ 'style' ],
				} );
			} );
			await wrapper.scrollIntoViewIfNeeded();
			await page.waitForTimeout( 1600 );

			const seen = await page.evaluate( () => window.tmbSeen.size );

			if ( 'reduce' === reducedMotion ) {
				expect( seen ).toBe( 0 );
			} else {
				expect( seen ).toBeGreaterThan( 3 );
			}

			// It always settles back where it started.
			expect( await position( wrapper ) ).toBe( 50 );

			await context.close();
		}
	} );

	test( 'forged settings are cleaned on the server and in the browser', async ( {
		page,
	} ) => {
		const dialogs = [];
		page.on( 'dialog', ( dialog ) => {
			dialogs.push( dialog.message() );
			dialog.dismiss();
		} );

		await page.goto( site.forged );

		const wrapper = page.locator( '.tmb-compare' );
		const range = wrapper.locator( 'input.tmb-compare__range' );

		expect( await position( wrapper ) ).toBe( 100 );
		await expect( wrapper ).toHaveAttribute(
			'data-orientation',
			'horizontal'
		);
		await expect( range ).toHaveAttribute(
			'aria-label',
			/^(alert\(1\))?Name$/
		);
		await expect( range ).toHaveAttribute(
			'aria-valuetext',
			'Before 100%, After 0%'
		);
		expect( await wrapper.locator( 'img[src="x"], script' ).count() ).toBe(
			0
		);

		// A hand-written wrapper with a broken config doesn't break the script.
		const errors = [];
		page.on( 'pageerror', ( error ) => errors.push( error.message ) );
		await page.evaluate( () => {
			const element = document.createElement( 'div' );
			element.className = 'tmb-compare';
			element.setAttribute(
				'data-tmb-compare',
				'{"start":"lots","orientation":"sideways","valueText":"<b>{nope}</b>","before":42}'
			);
			element.innerHTML =
				'<div data-compare-part="before"></div><div data-compare-part="after"></div><input class="tmb-compare__range" type="range" hidden>';
			document.body.append( element );
			window.tmbCompare.init();
		} );

		const added = page.locator( 'body > .tmb-compare' );

		expect( await position( added ) ).toBe( 50 );
		await expect( added.locator( 'input' ) ).toHaveAttribute(
			'aria-valuetext',
			'Before 50%, After 50%'
		);
		expect( errors ).toEqual( [] );
		expect( dialogs ).toEqual( [] );
	} );

	test( 'without both layers there’s no control', async ( { page } ) => {
		await page.goto( site.missing );

		await expect( page.locator( '.tmb-compare' ) ).toHaveCount( 1 );
		await expect( page.locator( 'input.tmb-compare__range' ) ).toHaveCount(
			0
		);
	} );

	test( 'editor: every layout inserts valid blocks, with parts and a working view switch', async ( {
		page,
	} ) => {
		for ( const layout of [ 'classic', 'minimal', 'vertical', 'hover' ] ) {
			const markup = await compareMarkup( page, layout );

			expect( await invalidBlocks( page, markup ), layout ).toEqual( [] );
			expect( markup ).toContain( '"data-compare-part":"before"' );
			expect( markup ).toContain( '"data-compare-part":"after"' );
			expect( markup ).toContain( '"data-compare-part":"handle"' );
		}

		// The last one is still open: select it and use the toolbar.
		const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' );
		const wrapper = canvas.locator( '.tmb-compare' ).first();

		await page.evaluate( () => {
			const [ block ] = window.wp.data
				.select( 'core/block-editor' )
				.getBlocks();
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( block.clientId );
		} );

		await page
			.getByRole( 'button', { name: 'Before', exact: true } )
			.click();
		await expect.poll( () => position( wrapper ) ).toBe( 100 );
		await page
			.getByRole( 'button', { name: 'After', exact: true } )
			.click();
		await expect.poll( () => position( wrapper ) ).toBe( 0 );
		await page
			.getByRole( 'button', { name: 'Split', exact: true } )
			.click();
		await expect.poll( () => position( wrapper ) ).toBe( 50 );

		// Selecting the after layer's image shows the after layer.
		await page.evaluate( () => {
			const [ block ] = window.wp.data
				.select( 'core/block-editor' )
				.getBlocks();
			const after = block.innerBlocks.find(
				( child ) =>
					'after' ===
					child.attributes.htmlAttributes?.[ 'data-compare-part' ]
			);
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( after.innerBlocks[ 0 ].clientId );
		} );
		await expect.poll( () => position( wrapper ) ).toBe( 0 );

		// The part panel on a layer.
		await page.evaluate( () => {
			const [ block ] = window.wp.data
				.select( 'core/block-editor' )
				.getBlocks();
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( block.innerBlocks[ 0 ].clientId );
		} );
		await expect(
			page.getByRole( 'combobox', { name: 'This block is' } )
		).toHaveValue( 'before' );
	} );

	test( 'switched off, it leaves the inserter but keeps working', async ( {
		page,
	} ) => {
		await page.goto( '/wp-admin/options-general.php?page=thingamablocks' );
		await page.locator( '#thingamablocks-compare' ).uncheck();
		await page.getByRole( 'button', { name: 'Save Changes' } ).click();
		await page.waitForLoadState();

		try {
			await page.goto( site.classic );
			await expect(
				page.locator( 'input.tmb-compare__range' )
			).toHaveCount( 1 );

			await newPost( page );
			const inserter = await page.evaluate(
				() =>
					window.wp.blocks.getBlockType( 'thingamablocks/compare' )
						?.supports?.inserter
			);

			expect( inserter ).toBe( false );
		} finally {
			await page.goto(
				'/wp-admin/options-general.php?page=thingamablocks'
			);
			await page.locator( '#thingamablocks-compare' ).check();
			await page.getByRole( 'button', { name: 'Save Changes' } ).click();
			await page.waitForLoadState();
		}
	} );
} );
