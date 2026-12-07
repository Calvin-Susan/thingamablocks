/**
 * Front-end behaviour for the Before & After block.
 *
 * The server has already laid everything out: the after layer is cut away at
 * --tmb-compare-position and the handle sits there, so this script only moves
 * that one CSS variable. The control is the hidden <input type="range"> the
 * server added (keyboard and screen readers use it directly); the handle is a
 * picture of it that can also be dragged.
 *
 * - "handle":   drag the handle; a tap or click on the image jumps there. A
 *               swipe across the image scrolls the page or a carousel as usual.
 * - "anywhere": drag anywhere on the image (the other direction still scrolls).
 * - "hover":    with a mouse, the divider follows the pointer; touch works as
 *               "handle".
 */

const reducedMotion = window.matchMedia( '(prefers-reduced-motion: reduce)' );
const ORIENTATIONS = [ 'horizontal', 'vertical' ];
const INTERACTIONS = [ 'handle', 'anywhere', 'hover' ];
// How far (px) a press may move and still count as a tap.
const TAP_SLOP = 10;

const clamp = ( value ) =>
	Math.round( Math.min( 100, Math.max( 0, value ) ) * 10 ) / 10;

const text = ( value, fallback ) =>
	'string' === typeof value && value.trim()
		? value.trim().slice( 0, 150 )
		: fallback;

/**
 * Read the server's config again, defensively: the attribute can be edited
 * by anyone in their browser, or forged in saved content.
 *
 * @param {Element} element Wrapper.
 * @return {Object} Config.
 */
function readConfig( element ) {
	let raw = {};

	try {
		raw = JSON.parse( element.getAttribute( 'data-tmb-compare' ) ) || {};
	} catch ( error ) {
		raw = {};
	}

	const valueText = text( raw.valueText, '' );

	return {
		start: Number.isFinite( Number( raw.start ) )
			? clamp( Number( raw.start ) )
			: 50,
		orientation: ORIENTATIONS.includes( raw.orientation )
			? raw.orientation
			: 'horizontal',
		interaction: INTERACTIONS.includes( raw.interaction )
			? raw.interaction
			: 'handle',
		hint: false !== raw.hint,
		before: text( raw.before, 'Before' ),
		after: text( raw.after, 'After' ),
		valueText:
			valueText.includes( '{b}' ) && valueText.includes( '{a}' )
				? valueText
				: '{before} {b}, {after} {a}',
	};
}

/**
 * The first part of a kind that belongs to this comparison (not a nested one).
 *
 * @param {Element} element Wrapper.
 * @param {string}  part    Part name.
 * @return {Element|null} Part.
 */
function partOf( element, part ) {
	return (
		[
			...element.querySelectorAll( `[data-compare-part="${ part }"]` ),
		].find( ( node ) => node.closest( '.tmb-compare' ) === element ) || null
	);
}

/**
 * Position (0–100) of a pointer over the comparison.
 *
 * @param {Object} compare       Comparison record.
 * @param {Object} point         A pointer event, or its saved coordinates.
 * @param {number} point.clientX X in the viewport.
 * @param {number} point.clientY Y in the viewport.
 * @return {number} Position.
 */
function pointerPosition( compare, { clientX, clientY } ) {
	const rect = compare.element.getBoundingClientRect();

	if ( compare.vertical ) {
		return clamp( ( ( clientY - rect.top ) / rect.height ) * 100 );
	}

	return clamp( ( ( clientX - rect.left ) / rect.width ) * 100 );
}

/**
 * The range input's value for a divider position. Top to bottom, the value
 * is the second image's share, so the native "up" (↑, Page Up, a screen
 * reader's swipe up or "increase") moves the divider up, as
 * aria-orientation="vertical" promises.
 *
 * @param {Object} compare  Comparison record.
 * @param {number} position Position, 0–100.
 * @return {number} Range value (and back again: it's its own inverse).
 */
function rangeValue( compare, position ) {
	return compare.vertical ? 100 - position : position;
}

/**
 * Write the position on the next frame: at most one write (and one layout
 * read, for a pointer) per frame, however fast events arrive.
 *
 * @param {Object} compare Comparison record.
 */
function schedule( compare ) {
	if ( compare.frame ) {
		return;
	}

	compare.frame = window.requestAnimationFrame( () => {
		compare.frame = 0;

		if ( compare.pointer ) {
			compare.position = pointerPosition( compare, compare.pointer );
			compare.pointer = null;
		}

		render( compare );
	} );
}

/**
 * Move the divider.
 *
 * @param {Object} compare Comparison record.
 * @param {number} value   Position, 0–100.
 */
function setPosition( compare, value ) {
	compare.pointer = null;
	compare.position = clamp( value );
	schedule( compare );
}

/**
 * Move the divider to a pointer. Only the coordinates are kept here; they're
 * measured against the block in the next frame.
 *
 * @param {Object}       compare Comparison record.
 * @param {PointerEvent} event   Pointer event.
 */
function followPointer( compare, event ) {
	compare.pointer = { clientX: event.clientX, clientY: event.clientY };
	schedule( compare );
}

function render( compare ) {
	const { element, range, config, position } = compare;
	const rounded = Math.round( position );

	element.style.setProperty( '--tmb-compare-position', `${ position }%` );

	// The value and what screen readers say only change with the rounded
	// position, so they aren't rewritten on every frame of a drag.
	if ( rounded === compare.announced ) {
		return;
	}

	compare.announced = rounded;
	range.value = String( rangeValue( compare, rounded ) );

	// One pass, with a function, so a name containing "{a}" or "$&" is used as typed.
	const parts = {
		before: config.before,
		after: config.after,
		b: `${ rounded }%`,
		a: `${ 100 - rounded }%`,
	};

	range.setAttribute(
		'aria-valuetext',
		config.valueText.replace(
			/\{(before|after|b|a)\}/g,
			( match, key ) => parts[ key ]
		)
	);
}

/**
 * Glide to a position (a tap on the image, or the hint). Instant for visitors
 * who prefer reduced motion.
 *
 * @param {Object}   compare  Comparison record.
 * @param {number[]} stops    Positions to pass through, in order.
 * @param {number}   duration Total milliseconds.
 */
function glide( compare, stops, duration ) {
	stopGlide( compare );

	if ( reducedMotion.matches || ! stops.length ) {
		setPosition( compare, stops[ stops.length - 1 ] ?? compare.position );
		return;
	}

	const from = compare.position;
	const points = [ from, ...stops ];
	const segments = points.length - 1;
	const ease = ( t ) => ( t < 0.5 ? 2 * t * t : 1 - ( -2 * t + 2 ) ** 2 / 2 );
	const begin = performance.now();

	const step = ( now ) => {
		const progress = Math.min( 1, ( now - begin ) / duration );
		const index = Math.min(
			segments - 1,
			Math.floor( progress * segments )
		);
		const local = ease( progress * segments - index );

		compare.position = clamp(
			points[ index ] + ( points[ index + 1 ] - points[ index ] ) * local
		);
		render( compare );

		compare.glide = progress < 1 ? window.requestAnimationFrame( step ) : 0;
	};

	compare.glide = window.requestAnimationFrame( step );
}

function stopGlide( compare ) {
	if ( compare.glide ) {
		window.cancelAnimationFrame( compare.glide );
		compare.glide = 0;
	}
}

/**
 * Anything the visitor does ends the hint for good.
 *
 * @param {Object} compare Comparison record.
 */
function interacted( compare ) {
	compare.touched = true;
	compare.hintObserver?.disconnect();
	stopGlide( compare );
}

function startDrag( compare, event ) {
	interacted( compare );
	compare.dragging = event.pointerId;
	compare.moved = false;
	compare.element.setAttribute( 'data-dragging', '' );
	compare.handle?.setAttribute( 'data-dragging', '' );

	try {
		event.currentTarget.setPointerCapture( event.pointerId );
	} catch ( error ) {
		// Not capturable (e.g. a synthetic event); dragging still works while over the element.
	}
}

/**
 * @param {Object}  compare Comparison record.
 * @param {boolean} focus   Move focus to the control (after a real drag).
 */
function endDrag( compare, focus ) {
	if ( null === compare.dragging ) {
		return;
	}

	compare.dragging = null;
	compare.element.removeAttribute( 'data-dragging' );
	compare.handle?.removeAttribute( 'data-dragging' );

	// After a real drag the arrow keys carry on from here (a focus moved by the
	// pointer doesn't show a keyboard focus ring). Not after a press that
	// became a page scroll: that mustn't take focus from a form field.
	if ( focus ) {
		compare.range.focus( { preventScroll: true } );
	}
}

function bindPointer( compare ) {
	const { element, handle, config } = compare;

	const onDown = ( event ) => {
		if ( event.button > 0 || ! event.isPrimary ) {
			return;
		}

		// Keep a carousel or the page from treating the drag as its own, and
		// stop the browser selecting text or dragging an image.
		event.preventDefault();
		event.stopPropagation();
		startDrag( compare, event );

		// A mouse press on the image jumps there at once. A finger only moves it
		// once it slides, so a swipe that turns into a page scroll doesn't.
		if (
			event.currentTarget === element &&
			'touch' !== event.pointerType
		) {
			followPointer( compare, event );
		}
	};

	const onMove = ( event ) => {
		if ( compare.dragging === event.pointerId ) {
			compare.moved = true;
			followPointer( compare, event );
		}
	};

	const onUp = ( event ) => {
		if ( compare.dragging !== event.pointerId ) {
			return;
		}

		const finished = 'pointerup' === event.type;

		// "Drag anywhere": a finger tap (no slide) jumps there, like a click.
		if (
			finished &&
			! compare.moved &&
			'touch' === event.pointerType &&
			event.currentTarget === element
		) {
			glide( compare, [ pointerPosition( compare, event ) ], 250 );
		}

		endDrag( compare, finished && compare.moved );
	};

	const targets =
		'anywhere' === config.interaction ? [ element ] : [ handle ];

	targets.filter( Boolean ).forEach( ( target ) => {
		target.addEventListener( 'pointerdown', onDown );
		target.addEventListener( 'pointermove', onMove );
		target.addEventListener( 'pointerup', onUp );
		target.addEventListener( 'pointercancel', onUp );
		target.addEventListener( 'lostpointercapture', onUp );
	} );

	/*
	 * A tap or click on the image jumps the divider there. It's read from the
	 * press itself (down, then up nearby, without the browser taking it over
	 * for a scroll, which sends pointercancel instead of pointerup), not from
	 * "click", which phones don't always send after a touch.
	 */
	if ( 'anywhere' !== config.interaction ) {
		element.addEventListener( 'pointerdown', ( event ) => {
			compare.press =
				event.isPrimary && event.button <= 0
					? {
							id: event.pointerId,
							x: event.clientX,
							y: event.clientY,
							target: event.target,
					  }
					: null;
		} );

		element.addEventListener( 'pointercancel', () => {
			compare.press = null;
		} );

		element.addEventListener( 'pointerup', ( event ) => {
			const press = compare.press;
			compare.press = null;

			if (
				! press ||
				press.id !== event.pointerId ||
				Math.hypot( event.clientX - press.x, event.clientY - press.y ) >
					TAP_SLOP
			) {
				return;
			}

			const target = press.target;

			if (
				target === compare.range ||
				( handle && handle.contains( target ) ) ||
				target.closest?.( 'a, button, input, select, textarea, label' )
			) {
				return;
			}

			interacted( compare );
			glide( compare, [ pointerPosition( compare, event ) ], 250 );
		} );
	}

	// Hover: the divider follows a mouse (not touch or a pen).
	if ( 'hover' === config.interaction ) {
		element.addEventListener( 'pointermove', ( event ) => {
			if ( 'mouse' !== event.pointerType || null !== compare.dragging ) {
				return;
			}

			interacted( compare );
			followPointer( compare, event );
		} );
	}
}

function bindKeyboard( compare ) {
	const { range, handle } = compare;

	// Keys, and a screen reader's adjust gestures, all arrive as "input".
	range.addEventListener( 'input', () => {
		interacted( compare );
		setPosition( compare, rangeValue( compare, Number( range.value ) ) );
	} );

	// Reaching the control ends the hint, so it never moves (and is announced)
	// while someone is on it.
	range.addEventListener( 'focus', () => interacted( compare ) );

	// The input is invisible, so the handle shows its keyboard focus.
	const syncFocus = () =>
		handle?.toggleAttribute(
			'data-focus-visible',
			range.matches( ':focus-visible' )
		);

	range.addEventListener( 'focus', syncFocus );
	range.addEventListener( 'blur', syncFocus );
	range.addEventListener( 'keyup', syncFocus );
}

/**
 * A short nudge the first time the comparison is well into view, so visitors
 * see that it moves. Skipped with reduced motion, and if they've already
 * touched it.
 *
 * @param {Object} compare Comparison record.
 */
function bindHint( compare ) {
	if ( ! compare.config.hint || ! ( 'IntersectionObserver' in window ) ) {
		return;
	}

	compare.hintObserver = new IntersectionObserver(
		( entries ) => {
			if ( ! entries.some( ( entry ) => entry.isIntersecting ) ) {
				return;
			}

			compare.hintObserver.disconnect();

			if ( compare.touched || reducedMotion.matches ) {
				return;
			}

			const start = compare.position;
			const out = start > 50 ? -12 : 12;

			glide( compare, [ start + out, start - out * 0.5, start ], 1100 );
		},
		{ threshold: 0.6 }
	);

	compare.hintObserver.observe( compare.element );
}

/**
 * Set up one comparison.
 *
 * @param {Element} element Wrapper.
 * @return {Object|null} Comparison record.
 */
function setup( element ) {
	if ( element.tmbCompare ) {
		return null;
	}

	const range = [
		...element.querySelectorAll( ':scope > input.tmb-compare__range' ),
	][ 0 ];

	// No range: a layer is missing, so there's nothing to compare.
	if ( ! range ) {
		return null;
	}

	const config = readConfig( element );
	const compare = {
		element,
		range,
		config,
		handle: partOf( element, 'handle' ),
		vertical: 'vertical' === config.orientation,
		position: config.start,
		dragging: null,
		pointer: null,
		announced: null,
		touched: false,
		frame: 0,
		glide: 0,
	};

	element.tmbCompare = compare;
	range.hidden = false;
	render( compare );
	bindKeyboard( compare );
	bindPointer( compare );
	bindHint( compare );

	return compare;
}

/**
 * Set up every comparison inside `root` that isn't set up yet. Runs on page
 * load; call it again after adding comparisons with AJAX.
 *
 * @param {ParentNode} root Where to look.
 */
function init( root = document ) {
	root.querySelectorAll( '.tmb-compare[data-tmb-compare]' ).forEach( setup );
}

if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', () => init() );
} else {
	init();
}

window.tmbCompare = {
	init,
	/**
	 * Move a comparison's divider, e.g. from custom code.
	 *
	 * @param {Element|string} target   The comparison element or its HTML anchor.
	 * @param {number}         position 0–100.
	 */
	set( target, position ) {
		const element =
			'string' === typeof target
				? document.getElementById( target )
				: target;
		const compare = element?.tmbCompare;

		if ( compare && Number.isFinite( Number( position ) ) ) {
			interacted( compare );
			setPosition( compare, Number( position ) );
		}
	},
};
