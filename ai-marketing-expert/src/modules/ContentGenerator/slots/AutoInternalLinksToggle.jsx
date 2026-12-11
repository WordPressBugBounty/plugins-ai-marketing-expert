import { __ } from '@wordpress/i18n';
import { ToggleControl } from '../../../sdk-bridge';

const AutoInternalLinksToggle = ( { checked, onChange } ) => (
	<div className="aime-toggle-card">
		<ToggleControl
			label={ __( 'Auto Internal Linking', 'ai-marketing-expert' ) }
			help={ __( 'Automatically link relevant published articles on publish.', 'ai-marketing-expert' ) }
			checked={ !! checked }
			onChange={ onChange }
		/>
	</div>
);

export default AutoInternalLinksToggle;
