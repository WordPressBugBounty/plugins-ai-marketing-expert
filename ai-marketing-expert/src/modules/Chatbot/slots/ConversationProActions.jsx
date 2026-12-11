import { __ } from '@wordpress/i18n';
import { Button } from '../../../sdk-bridge';

const ConversationProActions = ( { isActive, isTakeover, takingOver, onExport, onTakeover } ) => (
	<>
		<Button variant="secondary" onClick={ onExport }>
			{ __( 'Export CSV', 'ai-marketing-expert' ) }
		</Button>
		{ isActive && ! isTakeover && (
			<Button variant="primary" onClick={ onTakeover } disabled={ takingOver } isBusy={ takingOver }>
				{ __( 'Take Over', 'ai-marketing-expert' ) }
			</Button>
		) }
	</>
);

export default ConversationProActions;
