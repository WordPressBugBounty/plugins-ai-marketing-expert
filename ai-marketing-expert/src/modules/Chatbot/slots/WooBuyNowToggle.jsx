import { __ } from '@wordpress/i18n';
import { ToggleControl } from '../../../sdk-bridge';

const WooBuyNowToggle = ( { checked, onChange } ) => (
	<ToggleControl
		label={ __( "Enable 'Buy Now' / Direct Checkout Link", 'ai-marketing-expert' ) }
		help={ __( "When enabled, WooCommerce shopping cards inside the chatbot include a direct 'Buy Now' checkout button alongside 'Add to Cart'.", 'ai-marketing-expert' ) }
		checked={ !! checked }
		onChange={ onChange }
	/>
);

export default WooBuyNowToggle;
