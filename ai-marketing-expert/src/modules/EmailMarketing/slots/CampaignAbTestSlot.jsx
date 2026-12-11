import { __ } from '@wordpress/i18n';
import { Spinner, isAiConfigured, aiDisabledTitle } from '../../../sdk-bridge';

const CampaignAbTestSlot = ( {
	abEnabled,
	setAbEnabled,
	abSubject,
	setAbSubject,
	emailSubject,
	stepErrors = {},
	setStepErrors,
	aiLoading,
	handleAiSubject,
} ) => {
	return (
		<>
			<div className="aime-premium-form-group" style={ { marginTop: 8 } }>
				<label className="aime-checkbox-row">
					<input
						type="checkbox"
						checked={ !! abEnabled }
						onChange={ ( e ) => {
							setAbEnabled( e.target.checked );
							if ( ! e.target.checked ) setAbSubject( '' );
						} }
					/>
					<span className="aime-checkbox-label">{ __( 'Enable A/B Testing', 'ai-marketing-expert' ) }</span>
				</label>
				<p className="aime-muted" style={ { fontSize: 12, marginTop: 2 } }>
					{ __( 'Test two subject lines - recipients are split 50/50 automatically.', 'ai-marketing-expert' ) }
				</p>
			</div>

			{ abEnabled && (
				<div className="aime-ab-test-panel">
					<div className="aime-ab-variant-row">
						<div className="aime-ab-variant">
							<span className="aime-ab-label aime-ab-label--a">A</span>
							<div className="aime-ab-variant-field">
								<label className="aime-premium-form-label">{ __( 'Subject A (Original)', 'ai-marketing-expert' ) }</label>
								<div className="aime-input-with-action">
									<input type="text" className="aime-premium-input" value={ emailSubject || '' } readOnly style={ { opacity: 0.7 } } />
									<button
										type="button"
										className="aime-btn-ai"
										onClick={ () => handleAiSubject( 'subject_a' ) }
										disabled={ ! isAiConfigured() || !! aiLoading }
										title={ ! isAiConfigured() ? aiDisabledTitle() : undefined }
									>
										{ aiLoading === 'subject_a' ? <><Spinner style={ { marginRight: 4 } } />{ __( '...', 'ai-marketing-expert' ) }</> : __( 'AI', 'ai-marketing-expert' ) }
									</button>
								</div>
							</div>
						</div>
						<div className="aime-ab-variant">
							<span className="aime-ab-label aime-ab-label--b">B</span>
							<div className="aime-ab-variant-field">
								<label className="aime-premium-form-label">{ __( 'Subject B (Variant)', 'ai-marketing-expert' ) }</label>
								<div className="aime-input-with-action">
									<input
										type="text"
										className={ `aime-premium-input${ stepErrors.ab_subject ? ' aime-input-error' : '' }` }
										placeholder={ __( 'Enter alternative subject line', 'ai-marketing-expert' ) }
										value={ abSubject || '' }
										onChange={ ( e ) => {
											setAbSubject( e.target.value );
											if ( setStepErrors ) {
												setStepErrors( ( prev ) => { const n = { ...prev }; delete n.ab_subject; return n; } );
											}
										} }
									/>
									<button
										type="button"
										className="aime-btn-ai"
										onClick={ () => handleAiSubject( 'subject_b' ) }
										disabled={ ! isAiConfigured() || !! aiLoading }
										title={ ! isAiConfigured() ? aiDisabledTitle() : undefined }
									>
										{ aiLoading === 'subject_b' ? <><Spinner style={ { marginRight: 4 } } />{ __( '...', 'ai-marketing-expert' ) }</> : __( 'AI', 'ai-marketing-expert' ) }
									</button>
								</div>
								{ stepErrors.ab_subject && <span className="aime-field-error">{ stepErrors.ab_subject }</span> }
							</div>
						</div>
					</div>
				</div>
			) }
		</>
	);
};

export default CampaignAbTestSlot;
