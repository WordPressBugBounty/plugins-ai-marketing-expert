import { __ } from '@wordpress/i18n';
import { TextControl } from '../../../sdk-bridge';

const CustomTrackingDomainSlot = ( { value, onChange } ) => (
	<div style={ { marginTop: 16 } }>
		<TextControl
			label={ __( 'Custom Tracking Domain (Branded CNAME)', 'ai-marketing-expert' ) }
			value={ value || '' }
			onChange={ onChange }
			placeholder="https://track.yourdomain.com"
			help={ __( 'Optional branded tracking domain (e.g. https://track.yourdomain.com). Point a CNAME DNS record to this site to mask tracking URLs and maximize domain reputation.', 'ai-marketing-expert' ) }
		/>
	</div>
);

export default CustomTrackingDomainSlot;
