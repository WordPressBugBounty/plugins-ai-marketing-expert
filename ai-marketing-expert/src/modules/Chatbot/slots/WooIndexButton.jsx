import { __ } from '@wordpress/i18n';
import { Button, LoadingBtn } from '../../../sdk-bridge';

const WooIndexButton = ( { indexing, onTriggerIndex } ) => (
	<>
		{ indexing ? (
			<LoadingBtn>{ __( 'Indexing...', 'ai-marketing-expert' ) }</LoadingBtn>
		) : (
			<Button variant="secondary" onClick={ () => onTriggerIndex( 'woo_product' ) }>
				{ __( 'Index WooCommerce Products', 'ai-marketing-expert' ) }
			</Button>
		) }
		{ indexing ? (
			<LoadingBtn primary>{ __( 'Indexing...', 'ai-marketing-expert' ) }</LoadingBtn>
		) : (
			<Button
				variant="primary"
				onClick={ async () => {
					await onTriggerIndex( 'wp_content' );
					await onTriggerIndex( 'woo_product' );
				} }
			>
				{ __( 'Index All Website Data', 'ai-marketing-expert' ) }
			</Button>
		) }
	</>
);

export default WooIndexButton;
