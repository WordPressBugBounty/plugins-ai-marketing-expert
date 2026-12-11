import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, SelectControl, Spinner, useApi } from '../../../sdk-bridge';

const ExportContactsButton = ( { lists = [], tags = [], onNotice } ) => {
	const { get } = useApi();
	const [ showModal, setShowModal ] = useState( false );
	const [ exportMode, setExportMode ] = useState( 'all' );
	const [ exportListId, setExportListId ] = useState( '' );
	const [ exportTagId, setExportTagId ] = useState( '' );
	const [ exporting, setExporting ] = useState( false );

	const handleExport = async () => {
		const params = { per_page: 5000 };
		let suffix = 'all';
		if ( exportMode === 'list' ) {
			if ( ! exportListId ) return;
			params.list_id = exportListId;
			suffix = `list-${ exportListId }`;
		}
		if ( exportMode === 'tag' ) {
			if ( ! exportTagId ) return;
			params.tag_id = exportTagId;
			suffix = `tag-${ exportTagId }`;
		}
		setExporting( true );
		try {
			const res = await get( '/email/subscribers', params );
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
			a.download = `contacts-${ suffix }-${ new Date().toISOString().slice( 0, 10 ) }.csv`;
			a.click();
			URL.revokeObjectURL( url );
			setShowModal( false );
			if ( onNotice ) {
				onNotice( { type: 'success', message: sprintf( __( 'Exported %d contact(s).', 'ai-marketing-expert' ), rows.length ) } );
			}
		} catch ( err ) {
			if ( onNotice ) {
				onNotice( { type: 'error', message: err.message } );
			}
		}
		setExporting( false );
	};

	return (
		<>
			<Button variant="secondary" onClick={ () => setShowModal( true ) }>
				{ __( 'Export Contacts', 'ai-marketing-expert' ) }
			</Button>

			{ showModal && (
				<div className="aime-premium-modal-overlay" onClick={ ( e ) => { if ( e.target === e.currentTarget ) setShowModal( false ); } }>
					<div className="aime-premium-modal">
						<div className="aime-premium-modal-header">
							<h3>{ __( 'Export Contacts', 'ai-marketing-expert' ) }</h3>
							<button className="aime-premium-modal-close" onClick={ () => setShowModal( false ) }>&times;</button>
						</div>
						<div className="aime-premium-modal-body">
							<div className="aime-premium-form-group">
								<label className="aime-premium-form-label">{ __( 'Export Type', 'ai-marketing-expert' ) }</label>
								<div className="aime-import-source-grid">
									<button type="button" className={ `aime-import-source-card${ exportMode === 'all' ? ' is-selected' : '' }` } onClick={ () => setExportMode( 'all' ) }>
										<span className="aime-import-source-title">{ __( 'All Contacts', 'ai-marketing-expert' ) }</span>
										<span className="aime-import-source-desc">{ __( 'Export every contact in the database', 'ai-marketing-expert' ) }</span>
									</button>
									<button type="button" className={ `aime-import-source-card${ exportMode === 'list' ? ' is-selected' : '' }` } onClick={ () => setExportMode( 'list' ) }>
										<span className="aime-import-source-title">{ __( 'By List', 'ai-marketing-expert' ) }</span>
										<span className="aime-import-source-desc">{ __( 'Export contacts assigned to one list', 'ai-marketing-expert' ) }</span>
									</button>
									<button type="button" className={ `aime-import-source-card${ exportMode === 'tag' ? ' is-selected' : '' }` } onClick={ () => setExportMode( 'tag' ) }>
										<span className="aime-import-source-title">{ __( 'By Tag', 'ai-marketing-expert' ) }</span>
										<span className="aime-import-source-desc">{ __( 'Export contacts assigned to one tag', 'ai-marketing-expert' ) }</span>
									</button>
								</div>
							</div>

							{ exportMode === 'list' && (
								<SelectControl
									label={ __( 'Select List', 'ai-marketing-expert' ) }
									value={ exportListId }
									options={ [
										{ label: __( 'Choose a list...', 'ai-marketing-expert' ), value: '' },
										...lists.map( ( l ) => ( { label: l.title, value: String( l.id ) } ) ),
									] }
									onChange={ setExportListId }
								/>
							) }

							{ exportMode === 'tag' && (
								<SelectControl
									label={ __( 'Select Tag', 'ai-marketing-expert' ) }
									value={ exportTagId }
									options={ [
										{ label: __( 'Choose a tag...', 'ai-marketing-expert' ), value: '' },
										...tags.map( ( t ) => ( { label: t.title, value: String( t.id ) } ) ),
									] }
									onChange={ setExportTagId }
								/>
							) }
						</div>
						<div className="aime-premium-modal-footer">
							<Button variant="secondary" onClick={ () => setShowModal( false ) }>{ __( 'Cancel', 'ai-marketing-expert' ) }</Button>
							<Button
								variant="primary"
								onClick={ handleExport }
								isBusy={ exporting }
								disabled={ exporting || ( exportMode === 'list' && ! exportListId ) || ( exportMode === 'tag' && ! exportTagId ) }
							>
								{ exporting ? <><Spinner style={ { marginRight: 4 } } />{ __( 'Exporting...', 'ai-marketing-expert' ) }</> : __( 'Download CSV', 'ai-marketing-expert' ) }
							</Button>
						</div>
					</div>
				</div>
			) }
		</>
	);
};

export default ExportContactsButton;
