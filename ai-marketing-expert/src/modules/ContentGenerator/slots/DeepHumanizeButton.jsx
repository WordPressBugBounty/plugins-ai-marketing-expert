import { __ } from '@wordpress/i18n';
import { Button, LoadingBtn } from '../../../sdk-bridge';

const DeepHumanizeButton = ( { humanizing, generating, aiConfigured, aiDisabledTitle, onHumanize } ) => (
	<div className="aime-humanize-wrap">
		{ humanizing ? (
			<LoadingBtn>{ __( 'Humanizing...', 'ai-marketing-expert' ) }</LoadingBtn>
		) : (
			<Button
				variant="secondary"
				onClick={ onHumanize }
				disabled={ ! aiConfigured || generating }
				title={ ! aiConfigured ? aiDisabledTitle : undefined }
				className="aime-btn-humanize"
			>
				{ '\u2728 ' + __( 'Deep Humanize', 'ai-marketing-expert' ) }
			</Button>
		) }
	</div>
);

export default DeepHumanizeButton;
