import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, Spinner, Card, useApi } from '../../../sdk-bridge';

const ExportContactsCard = ( { onNotice } ) => {
	const { get } = useApi();
	const [ loading, setLoading ] = useState( false );

	const handleExport = async () => {
		setLoading( true );
		try {
			const res = await get( '/email/subscribers', { per_page: 5000 } );
			const rows = res?.items || [];
			const headers = [ 'email', 'first_name', 'last_name', 'status', 'phone', 'company', 'city', 'country', 'created_at' ];
			const csv = [
				headers.join( ',' ),
				...rows.map( ( r ) => headers.map( ( h ) => `"${ String( r[ h ] ?? '' ).replace( /"/g, '""' ) }"` ).join( ',' ) ),
			].join( '\n' );
			const blob = new Blob( [ csv ], { type: 'text/csv;charset=utf-8;' } );
			const url = URL.createObjectURL( blob );
			const a = document.createElement( 'a' );
			a.href = url;
			a.download = `subscribers-${ new Date().toISOString().slice( 0, 10 ) }.csv`;
			a.click();
			URL.revokeObjectURL( url );
			if ( onNotice ) {
				onNotice( { type: 'success', message: sprintf( __( 'Exported %d contact(s).', 'ai-marketing-expert' ), rows.length ) } );
			}
		} catch ( err ) {
			if ( onNotice ) {
				onNotice( { type: 'error', message: err.message } );
			}
		}
		setLoading( false );
	};

	return (
		<Card title={ __( 'Export Contacts', 'ai-marketing-expert' ) }>
			<p>{ __( 'Download all subscribers as a CSV file.', 'ai-marketing-expert' ) }</p>
			<Button variant="secondary" onClick={ handleExport } isBusy={ loading }>
				{ loading
					? <><Spinner style={ { marginRight: 4 } } />{ __( 'Exporting...', 'ai-marketing-expert' ) }</>
					: __( 'Download CSV', 'ai-marketing-expert' )
				}
			</Button>
		</Card>
	);
};

export default ExportContactsCard;
