/**
 * Main App component — routes based on WordPress submenu slug.
 *
 * External add-on plugins (such as AI Marketing Expert Pro) can register
 * additional module pages via `window.aimeSDK.registerPage( slug, Component )`.
 */

import { useState, useEffect } from '@wordpress/element';
import AppLayout from './components/Layout/AppLayout';
import OverviewPage from './components/modules/Overview/OverviewPage';
import EmailMarketingPage from './components/modules/EmailMarketing/EmailMarketingPage';
import ContentGeneratorPage from './components/modules/ContentGenerator/ContentGeneratorPage';
import SocialMediaPage from './components/modules/SocialMedia/SocialMediaPage';
import SeoPage from './components/modules/Seo/SeoPage';
import ChatbotPage from './components/modules/Chatbot/ChatbotPage';
import SiteAnalyticsPage from './components/modules/SiteAnalytics/SiteAnalyticsPage';
import WorkflowAutomationPromo from './components/modules/WorkflowAutomationPromo';
import AiProvidersPage from './components/modules/Settings/AiProvidersPage';
import SettingsPage from './components/modules/Settings/SettingsPage';

const App = () => {
	const currentPage = window.aimeData?.currentPage || 'ai-marketing-expert';
	const [ RegisteredExtPage, setRegisteredExtPage ] = useState(
		() => window.aimeSDK?.getPage?.( currentPage ) || null
	);

	useEffect( () => {
		const sync = () => {
			const Page = window.aimeSDK?.getPage?.( currentPage ) || null;
			setRegisteredExtPage( () => Page );
		};

		// Catch any Pro extension registered between initial render and effect mount.
		sync();
		window.addEventListener( 'aime:extensions-updated', sync );
		return () => window.removeEventListener( 'aime:extensions-updated', sync );
	}, [ currentPage ] );

	// Allow external Pro add-ons to provide a full page for any registered slug.
	if ( RegisteredExtPage ) {
		return <RegisteredExtPage />;
	}

	// ── Dashboard ────────────────────────────────────────────
	if ( currentPage === 'ai-marketing-expert' ) {
		return (
			<AppLayout>
				<OverviewPage />
			</AppLayout>
		);
	}

	// ── Email Marketing (with internal sidebar) ──────────────
	if ( currentPage === 'ai-marketing-expert-email' ) {
		return <EmailMarketingPage />;
	}

	// ── Content Generator (with internal sidebar) ───────────
	if ( currentPage === 'ai-marketing-expert-content' ) {
		return <ContentGeneratorPage />;
	}

	// ── Social Media (with internal sidebar) ─────────────────
	if ( currentPage === 'ai-marketing-expert-social' ) {
		return <SocialMediaPage />;
	}

	// ── SEO (with internal sidebar) ──────────────────────────
	if ( currentPage === 'ai-marketing-expert-seo' ) {
		return <SeoPage />;
	}

	// ── Chatbot (with internal sidebar) ─────────────────────
	if ( currentPage === 'ai-marketing-expert-chatbot' ) {
		return <ChatbotPage />;
	}

	// ── Site Analytics (with internal sidebar) ──────────────
	if ( currentPage === 'ai-marketing-expert-analytics' ) {
		return <SiteAnalyticsPage />;
	}

	// ── Workflow Automation (Pro add-on overview when Pro is not active) ──
	if ( currentPage === 'ai-marketing-expert-workflow-automation' ) {
		return <WorkflowAutomationPromo />;
	}

	// ── AI Providers ─────────────────────────────────────────
	if ( currentPage === 'ai-marketing-expert-ai-providers' ) {
		return (
			<AppLayout>
				<AiProvidersPage />
			</AppLayout>
		);
	}

	// ── Settings ─────────────────────────────────────────────
	if ( currentPage === 'ai-marketing-expert-settings' ) {
		return (
			<AppLayout>
				<SettingsPage />
			</AppLayout>
		);
	}

	// ── Fallback to Dashboard ────────────────────────────────
	return (
		<AppLayout>
			<OverviewPage />
		</AppLayout>
	);
};

export default App;