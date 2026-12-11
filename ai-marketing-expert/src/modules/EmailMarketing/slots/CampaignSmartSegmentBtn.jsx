import { __ } from '@wordpress/i18n';

const CampaignSmartSegmentBtn = ( { recipientMode, recipientType, smartSegment, setRecipientMode, setRecipientType, setSelectedRecipients } ) => (
	<button
		type="button"
		className={ `aime-toggle-btn${ recipientMode === 'specific' && recipientType === 'segments' ? ' is-selected' : '' }` }
		onClick={ () => {
			setRecipientMode( 'specific' );
			setRecipientType( 'segments' );
			setSelectedRecipients( [ smartSegment.type ] );
		} }
	>
		<span>{ __( 'Smart Segments', 'ai-marketing-expert' ) }</span>
	</button>
);

export default CampaignSmartSegmentBtn;
