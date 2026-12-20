/**
 * Workflow Automation — Informational Pro Add-on Overview Page.
 *
 * Shown in the Free plugin when the separate AI Marketing Expert Pro add-on
 * is not installed. Contains no locked code — purely informational overview
 * of what the Pro add-on provides.
 */

import { __ } from '@wordpress/i18n';
import AppLayout from '../Layout/AppLayout';
import ProPromoCard from '../common/ProPromoCard';

const FEATURES = [
	{
		title: __( 'Visual Drag-and-Drop Workflow Builder', 'ai-marketing-expert' ),
		description: __(
			'Design multi-step marketing automations on an interactive canvas with triggers, actions, delays, and real-time execution graphs.',
			'ai-marketing-expert'
		),
	},
	{
		title: __( 'AI Text-to-Workflow Generator', 'ai-marketing-expert' ),
		description: __(
			'Describe the automation you want in plain language — AI builds the entire workflow graph and pre-fills prompts automatically.',
			'ai-marketing-expert'
		),
	},
	{
		title: __( 'WooCommerce Cart & Order Triggers', 'ai-marketing-expert' ),
		description: __(
			'Trigger automated abandoned cart recovery sequences with 1-click checkout links, post-purchase follow-ups, and VIP customer flows.',
			'ai-marketing-expert'
		),
	},
	{
		title: __( 'Smart Delays & Conditional Branching', 'ai-marketing-expert' ),
		description: __(
			'Pause workflows for minutes, hours, or days and split execution into Yes/No paths based on cart type, order value, or AI outputs.',
			'ai-marketing-expert'
		),
	},
	{
		title: __( 'Cross-Module Marketing Actions', 'ai-marketing-expert' ),
		description: __(
			'Chain actions across Blog Content Generation, On-Page SEO Audits, Email Campaigns, Drip Funnels, Social Posts, and Direct SMTP Emails.',
			'ai-marketing-expert'
		),
	},
	{
		title: __( 'Webhooks, Forms & Blueprint Templates', 'ai-marketing-expert' ),
		description: __(
			'Start workflows from inbound webhooks, Contact Form 7, user registrations, comments, or schedules — plus ready-to-launch blueprints.',
			'ai-marketing-expert'
		),
	},
];

const WorkflowAutomationPromo = () => {
	return (
		<AppLayout module="workflow-automation" subHeading={ __( 'Workflow Automation', 'ai-marketing-expert' ) }>
			<ProPromoCard
				title={ __( 'Automate Your Entire WordPress Marketing Stack', 'ai-marketing-expert' ) }
				description={ __(
					'Workflow Automation is available in the separate AI Marketing Expert Pro add-on plugin. Connect triggers, AI steps, delays, conditions, and cross-module actions into hands-free growth engines — right inside WordPress.',
					'ai-marketing-expert'
				) }
				highlights={ FEATURES }
				medium="workflow_promo"
				campaign="workflow_automation"
				accent="#1B5E20"
			/>
		</AppLayout>
	);
};

export default WorkflowAutomationPromo;
