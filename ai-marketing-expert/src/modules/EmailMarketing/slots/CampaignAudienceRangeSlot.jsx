import { __ } from '@wordpress/i18n';

const CampaignAudienceRangeSlot = ( { contactCount, audienceRange, setAudienceRange } ) => {
	if ( ! contactCount || contactCount <= 0 ) {
		return null;
	}

	return (
		<div className="aime-audience-slider" style={ { marginTop: 20 } }>
			<label className="aime-premium-form-label">{ __( 'Audience Range', 'ai-marketing-expert' ) }</label>
			<p className="aime-muted" style={ { margin: '0 0 12px', fontSize: 13 } }>
				{ __( 'Drag the handles to select a portion of your audience. Useful for splitting sends or A/B testing.', 'ai-marketing-expert' ) }
			</p>
			<div className="aime-range-slider-wrap">
				<input
					type="range"
					min={ 0 }
					max={ contactCount }
					step={ 1 }
					value={ audienceRange[ 0 ] }
					onChange={ ( e ) => {
						const v = Math.min( parseInt( e.target.value, 10 ), audienceRange[ 1 ] );
						setAudienceRange( [ v, audienceRange[ 1 ] ] );
					} }
					className="aime-range-input aime-range-start"
				/>
				<input
					type="range"
					min={ 0 }
					max={ contactCount }
					step={ 1 }
					value={ audienceRange[ 1 ] }
					onChange={ ( e ) => {
						const v = Math.max( parseInt( e.target.value, 10 ), audienceRange[ 0 ] );
						setAudienceRange( [ audienceRange[ 0 ], v ] );
					} }
					className="aime-range-input aime-range-end"
				/>
				<div
					className="aime-range-track-fill"
					style={ {
						left: `${ ( audienceRange[ 0 ] / contactCount ) * 100 }%`,
						width: `${ ( ( audienceRange[ 1 ] - audienceRange[ 0 ] ) / contactCount ) * 100 }%`,
					} }
				/>
			</div>
			<div className="aime-range-labels">
				<span>0</span>
				{ [ 0.25, 0.5, 0.75 ].map( ( pct ) => {
					const v = Math.round( contactCount * pct );
					return <span key={ pct }>{ v.toLocaleString() }</span>;
				} ) }
				<span>{ contactCount.toLocaleString() }</span>
			</div>
			<div className="aime-range-inputs" style={ { display: 'flex', gap: 12, marginTop: 10 } }>
				<div>
					<label className="aime-muted" style={ { fontSize: 11 } }>{ __( 'Start', 'ai-marketing-expert' ) }</label>
					<input
						type="number"
						className="aime-premium-input"
						min={ 0 }
						max={ audienceRange[ 1 ] }
						value={ audienceRange[ 0 ] }
						onChange={ ( e ) => {
							const v = Math.max( 0, Math.min( parseInt( e.target.value, 10 ) || 0, audienceRange[ 1 ] ) );
							setAudienceRange( [ v, audienceRange[ 1 ] ] );
						} }
					/>
				</div>
				<div>
					<label className="aime-muted" style={ { fontSize: 11 } }>{ __( 'End', 'ai-marketing-expert' ) }</label>
					<input
						type="number"
						className="aime-premium-input"
						min={ audienceRange[ 0 ] }
						max={ contactCount }
						value={ audienceRange[ 1 ] }
						onChange={ ( e ) => {
							const v = Math.min( contactCount, Math.max( parseInt( e.target.value, 10 ) || 0, audienceRange[ 0 ] ) );
							setAudienceRange( [ audienceRange[ 0 ], v ] );
						} }
					/>
				</div>
			</div>
		</div>
	);
};

export default CampaignAudienceRangeSlot;
