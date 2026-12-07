import { SVG, Path, Rect, Circle } from '@wordpress/primitives';

import { GB_ICON_CLASS } from '../shared/gb';

// A frame split by a divider with a round handle.
export const compareIcon = (
	<SVG
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 24 24"
		className={ GB_ICON_CLASS }
		aria-hidden="true"
	>
		<Path d="M3 5h8v14H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm.5 1.5v11h7v-11Z" />
		<Path d="M13 5h8a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-8Z" />
		<Rect x="11.25" y="3" width="1.5" height="18" rx=".75" />
		<Circle cx="12" cy="12" r="2.5" />
	</SVG>
);

const frame = ( children ) => (
	<SVG
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 48 48"
		className={ GB_ICON_CLASS }
		aria-hidden="true"
	>
		<Path d="M6 10h36a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Zm0 2v24h36V12Z" />
		{ children }
	</SVG>
);

export const variationIcons = {
	classic: frame(
		<>
			<Path d="M24 12h18v24H24Z" />
			<Rect x="23" y="10" width="2" height="28" />
			<Circle cx="24" cy="24" r="5" />
			<Rect x="8" y="15" width="8" height="3" rx="1" />
		</>
	),
	minimal: frame(
		<>
			<Path d="M24 12h18v24H24Z" />
			<Rect x="23.25" y="10" width="1.5" height="28" />
			<Circle cx="24" cy="24" r="2.5" />
		</>
	),
	vertical: frame(
		<>
			<Path d="M6 24h36v12H6Z" />
			<Rect x="4" y="23" width="40" height="2" />
			<Circle cx="24" cy="24" r="5" />
		</>
	),
	hover: frame(
		<>
			<Path d="M30 12h12v24H30Z" />
			<Rect x="29" y="10" width="2" height="28" />
			<Path d="m33 27 5 2-2 1 2 3-1 1-2-3-1 2Z" />
		</>
	),
};
