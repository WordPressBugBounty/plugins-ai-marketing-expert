/**
 * Workflow Automation — Informational Pro Add-on Overview Page.
 *
 * Shown in the Free plugin when the separate AI Marketing Expert Pro add-on
 * is not installed. Contains no locked code — purely informational overview
 * of what the Pro add-on provides.
 */

import { __ } from '@wordpress/i18n';
import AppLayout from '../Layout/AppLayout';
import Card from '../common/Card';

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
			'Describe the automation you want in plain English or Bengali — AI automatically builds the entire workflow graph and pre-fills prompts.',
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
		<AppLayout>
			<div style={ { maxWidth: '980px', margin: '0 auto', padding: '16px 0 40px' } }>
				<Card>
					<div style={ { padding: '28px 24px', textAlign: 'center' } }>
						<span
							style={ {
								display: 'inline-block',
								padding: '4px 12px',
								borderRadius: '999px',
								background: '#fef3c7',
								color: '#92400e',
								fontWeight: 600,
								fontSize: '12px',
								marginBottom: '12px',
							} }
						>
							{ __( 'AI Marketing Expert Pro Add-on', 'ai-marketing-expert' ) }
						</span>
						<h1 style={ { margin: '0 0 12px', fontSize: '26px', lineHeight: 1.3 } }>
							{ __( 'Automate Your Entire WordPress Marketing Stack', 'ai-marketing-expert' ) }
						</h1>
						<p
							style={ {
								margin: '0 auto 24px',
								maxWidth: '660px',
								fontSize: '15px',
								lineHeight: 1.6,
								color: '#4b5563',
							} }
						>
							{ __(
								'Workflow Automation is available as part of the separate AI Marketing Expert Pro add-on plugin. Connect triggers, AI steps, delays, conditions, and cross-module actions into hands-free growth engines — right inside WordPress.',
								'ai-marketing-expert'
							) }
						</p>
						<div style={ { display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' } }>
							<a
								href="https://wpthemespace.com/ai-marketing-expert/"
								target="_blank"
								rel="noopener noreferrer"
								className="button button-primary button-hero"
								style={ { textDecoration: 'none' } }
							>
								{ __( 'Get AI Marketing Expert Pro', 'ai-marketing-expert' ) }
							</a>
							<a
								href="https://wpthemespace.com/ai-marketing-expert-docs"
								target="_blank"
								rel="noopener noreferrer"
								className="button button-secondary button-hero"
								style={ { textDecoration: 'none' } }
							>
								{ __( 'Explore Documentation', 'ai-marketing-expert' ) }
							</a>
						</div>
					</div>
				</Card>

				<div
					style={ {
						display: 'grid',
						gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
						gap: '16px',
						marginTop: '20px',
					} }
				>
					{ FEATURES.map( ( item, idx ) => (
						<Card key={ idx }>
							<div style={ { padding: '18px' } }>
								<h3 style={ { margin: '0 0 8px', fontSize: '15px', fontWeight: 600 } }>
									{ item.title }
								</h3>
								<p style={ { margin: 0, fontSize: '13.5px', lineHeight: 1.55, color: '#4b5563' } }>
									{ item.description }
								</p>
							</div>
						</Card>
					) ) }
				</div>
			</div>
		</AppLayout>
	);
};

export default WorkflowAutomationPromo;
