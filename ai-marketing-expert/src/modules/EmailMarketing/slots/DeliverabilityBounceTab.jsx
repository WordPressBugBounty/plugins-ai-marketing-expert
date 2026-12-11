import { useState, useEffect, useCallback } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, TextControl, SelectControl, ToggleControl, Spinner, Card, Notice, useApi } from '../../../sdk-bridge';

const DeliverabilityBounceTab = () => {
	const { get, post } = useApi();
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ notice, setNotice ] = useState( null );
	const [ testingImap, setTestingImap ] = useState( false );
	const [ imapNotice, setImapNotice ] = useState( null );
	const [ syncingEsp, setSyncingEsp ] = useState( false );
	const [ espNotice, setEspNotice ] = useState( null );
	const [ deliv, setDeliv ] = useState( {
		imap_mailbox_count: 0,
		cloud_esp_count: 0,
		total_bounced: 0,
		active_esp_names: [],
		last_esp_sync: '',
		auto_sync_esp: true,
		imap_enabled: false,
		imap_host: '',
		imap_port: 993,
		imap_encryption: 'ssl',
		imap_username: '',
		imap_password: '',
	} );

	const load = useCallback( async () => {
		setLoading( true );
		try {
			const res = await get( '/email/deliverability/settings' );
			if ( res ) setDeliv( ( prev ) => ( { ...prev, ...res } ) );
		} catch ( err ) {
			setNotice( { type: 'error', message: err.message } );
		}
		setLoading( false );
	}, [ get ] );

	useEffect( () => { load(); }, [ load ] );

	const handleSave = async () => {
		setSaving( true );
		setNotice( null );
		try {
			await post( '/email/deliverability/settings', deliv );
			setNotice( { type: 'success', message: __( 'Deliverability settings saved.', 'ai-marketing-expert' ) } );
		} catch ( err ) {
			setNotice( { type: 'error', message: err.message } );
		}
		setSaving( false );
	};

	const handleTestImap = async () => {
		setTestingImap( true );
		setImapNotice( null );
		try {
			const res = await post( '/email/deliverability/test-imap', {
				host: deliv.imap_host,
				port: deliv.imap_port,
				encryption: deliv.imap_encryption,
				username: deliv.imap_username,
				password: deliv.imap_password,
			} );
			setImapNotice( { type: res?.success ? 'success' : 'error', message: res?.message || __( 'IMAP test complete.', 'ai-marketing-expert' ) } );
		} catch ( err ) {
			setImapNotice( { type: 'error', message: err.message } );
		}
		setTestingImap( false );
	};

	const handleSyncEsp = async () => {
		setSyncingEsp( true );
		setEspNotice( null );
		try {
			const res = await post( '/email/deliverability/sync-esp', {} );
			setEspNotice( { type: res?.success ? 'success' : 'error', message: res?.message || __( 'Bounce sync completed.', 'ai-marketing-expert' ) } );
			await load();
		} catch ( err ) {
			setEspNotice( { type: 'error', message: err.message } );
		}
		setSyncingEsp( false );
	};

	if ( loading ) {
		return <div style={ { padding: 24, textAlign: 'center' } }><Spinner /></div>;
	}

	return (
		<div className="aime-settings-form">
			{ notice && <Notice type={ notice.type } message={ notice.message } onDismiss={ () => setNotice( null ) } /> }

			<Card title={ __( 'Deliverability & Bounce Health Overview', 'ai-marketing-expert' ) }>
				<p className="aime-card-description" style={ { margin: '0 0 16px' } }>
					{ __( 'Multi-channel monitoring safeguards your sender reputation by automatically identifying hard bounces and spam complaints across IMAP mailboxes and Cloud ESPs (Brevo, SendGrid, Mailgun).', 'ai-marketing-expert' ) }
				</p>
				<div className="aime-usage-stats" style={ { marginBottom: 16, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--aime-border, #e2e8f0)' } }>
					<div className="aime-usage-stat">
						<span className="aime-usage-stat-val">{ deliv.imap_mailbox_count || 0 }</span>
						<span className="aime-usage-stat-label">{ __( 'Active IMAP Mailboxes', 'ai-marketing-expert' ) }</span>
					</div>
					<div className="aime-usage-stat">
						<span className="aime-usage-stat-val">{ deliv.cloud_esp_count || 0 }</span>
						<span className="aime-usage-stat-label">{ __( 'Cloud ESP Connections', 'ai-marketing-expert' ) }</span>
					</div>
					<div className="aime-usage-stat">
						<span className="aime-usage-stat-val">{ deliv.total_bounced || 0 }</span>
						<span className="aime-usage-stat-label">{ __( 'Quarantined Bounces', 'ai-marketing-expert' ) }</span>
					</div>
				</div>
				{ espNotice && <Notice type={ espNotice.type } message={ espNotice.message } onDismiss={ () => setEspNotice( null ) } /> }
				<div style={ { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' } }>
					<Button variant="primary" onClick={ handleSyncEsp } isBusy={ syncingEsp } disabled={ syncingEsp }>
						{ syncingEsp ? __( 'Scanning Bounces...', 'ai-marketing-expert' ) : __( 'Run Bounce & ESP Sync Now', 'ai-marketing-expert' ) }
					</Button>
					{ deliv.last_esp_sync && (
						<span className="aime-muted" style={ { fontSize: 12 } }>
							{ __( 'Last sync:', 'ai-marketing-expert' ) } { deliv.last_esp_sync }
						</span>
					) }
				</div>
			</Card>

			<Card title={ __( 'IMAP Bounce Mailbox & Auto-Sync', 'ai-marketing-expert' ) }>
				<ToggleControl
					label={ __( 'Enable Daily Automatic Bounce & ESP Suppression Sync', 'ai-marketing-expert' ) }
					checked={ !! deliv.auto_sync_esp }
					onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, auto_sync_esp: v } ) ) }
				/>
				<ToggleControl
					label={ __( 'Enable Dedicated Legacy IMAP Bounce Mailbox', 'ai-marketing-expert' ) }
					checked={ !! deliv.imap_enabled }
					onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, imap_enabled: v } ) ) }
				/>
				{ deliv.imap_enabled && (
					<div style={ { marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 } }>
						<TextControl label={ __( 'IMAP Host', 'ai-marketing-expert' ) } value={ deliv.imap_host || '' } onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, imap_host: v } ) ) } placeholder="imap.gmail.com" />
						<TextControl label={ __( 'IMAP Port', 'ai-marketing-expert' ) } value={ String( deliv.imap_port || 993 ) } onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, imap_port: parseInt( v, 10 ) || 993 } ) ) } />
						<SelectControl
							label={ __( 'Encryption', 'ai-marketing-expert' ) }
							value={ deliv.imap_encryption || 'ssl' }
							options={ [ { label: 'SSL', value: 'ssl' }, { label: 'TLS', value: 'tls' }, { label: 'None', value: 'none' } ] }
							onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, imap_encryption: v } ) ) }
						/>
						<TextControl label={ __( 'Username / Email', 'ai-marketing-expert' ) } value={ deliv.imap_username || '' } onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, imap_username: v } ) ) } />
						<TextControl label={ __( 'Password / App Password', 'ai-marketing-expert' ) } type="password" value={ deliv.imap_password || '' } onChange={ ( v ) => setDeliv( ( p ) => ( { ...p, imap_password: v } ) ) } />
					</div>
				) }
				{ imapNotice && <div style={ { marginTop: 12 } }><Notice type={ imapNotice.type } message={ imapNotice.message } onDismiss={ () => setImapNotice( null ) } /></div> }
				<div style={ { marginTop: 16, display: 'flex', gap: 10 } }>
					<Button variant="primary" onClick={ handleSave } isBusy={ saving } disabled={ saving }>
						{ saving ? __( 'Saving...', 'ai-marketing-expert' ) : __( 'Save Deliverability Settings', 'ai-marketing-expert' ) }
					</Button>
					{ deliv.imap_enabled && (
						<Button variant="secondary" onClick={ handleTestImap } isBusy={ testingImap } disabled={ testingImap }>
							{ testingImap ? __( 'Testing...', 'ai-marketing-expert' ) : __( 'Test IMAP Connection', 'ai-marketing-expert' ) }
						</Button>
					) }
				</div>
			</Card>
		</div>
	);
};

export default DeliverabilityBounceTab;
