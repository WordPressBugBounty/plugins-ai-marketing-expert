import { __ } from '@wordpress/i18n';
import { CheckboxControl } from '../../../sdk-bridge';

const AdvancedValidationFields = ( { validation = {}, onChange, mode = 'wp' } ) => {
	const items = [
		{ key: 'skip_disposable', label: __( 'Skip disposable or temporary email', 'ai-marketing-expert' ) },
		{ key: 'skip_role_based', label: __( 'Skip role-based emails like info@, support@, admin@', 'ai-marketing-expert' ) },
		{ key: 'skip_spam_patterns', label: __( 'Skip suspicious spam-pattern emails', 'ai-marketing-expert' ) },
		{ key: 'check_mx', label: __( 'Check MX records before import', 'ai-marketing-expert' ) },
	];

	if ( mode === 'native' ) {
		return (
			<>
				{ items.map( ( item ) => (
					<label key={ item.key } className="aime-checkbox-label">
						<input
							type="checkbox"
							checked={ !! validation[ item.key ] }
							onChange={ ( e ) => onChange( item.key, e.target.checked ) }
						/>{ ' ' }
						<span>{ item.label }</span>
					</label>
				) ) }
			</>
		);
	}

	return (
		<>
			{ items.map( ( item ) => (
				<CheckboxControl
					key={ item.key }
					label={ item.label }
					checked={ !! validation[ item.key ] }
					onChange={ ( v ) => onChange( item.key, v ) }
				/>
			) ) }
		</>
	);
};

export default AdvancedValidationFields;
