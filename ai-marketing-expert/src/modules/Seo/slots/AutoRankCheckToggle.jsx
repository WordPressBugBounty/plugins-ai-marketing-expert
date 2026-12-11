import { __ } from '@wordpress/i18n';
import { ToggleControl } from '../../../sdk-bridge';

const AutoRankCheckToggle = ( { checked, onChange } ) => (
	<ToggleControl
		label={ __( 'Auto Daily Rank Check', 'ai-marketing-expert' ) }
		help={ __( 'Automatically check keyword rankings once per day via cron.', 'ai-marketing-expert' ) }
		checked={ !! checked }
		onChange={ onChange }
	/>
);

export default AutoRankCheckToggle;
