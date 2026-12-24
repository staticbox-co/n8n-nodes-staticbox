import {
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestOptions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';
import codex from './StaticBox.node.json';

const BASE_URL = 'https://staticbox.co';

interface Answer {
	statusCode: number;
	headers: IDataObject;
	body: unknown;
}

/** Says what to do next. Links from the API are left out: they open the owner's browser or account. */
export function explain(statusCode: number, body: IDataObject): string {
	const message = typeof body.message === 'string' ? body.message : '';
	if (body.error === 'registration_required' || body.error === 'claim_required') {
		return 'The first 5 minutes of this browser are over. Open https://staticbox.co/box in the web browser you created it with and enter your email to go on free for 7 days, no card needed. The API key stays the same.';
	}
	if (statusCode === 402) {
		return 'The free time of this browser is used up. Open https://staticbox.co/box to keep it.';
	}
	if (statusCode === 401) {
		return 'StaticBox does not know this API key. Copy it again from https://staticbox.co/box, Connect agent.';
	}
	if (message.includes('aria-ref') || message.includes('current ref')) {
		return 'That ref is not on the page any more. Use List Elements and take a ref from its answer.';
	}
	if (statusCode === 422 && message) {
		return message.replace(/https?:\/\/staticbox\.co\/\S+/g, '').slice(0, 400);
	}
	return `StaticBox returned HTTP ${statusCode}. Try again shortly.`;
}

export class StaticBox implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'StaticBox',
		name: 'staticBox',
		icon: { light: 'file:../../icons/staticbox.svg', dark: 'file:../../icons/staticbox.svg' },
		group: ['transform'],
		codex,
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Open, read, click, type and check web pages in your own Chrome browser that keeps your logins',
		defaults: { name: 'StaticBox' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'staticBoxApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Browser', value: 'browser' },
					{ name: 'Page', value: 'page' },
				],
				default: 'page',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['browser'] } },
				options: [
					{
						name: 'Get Box Status',
						value: 'getBoxStatus',
						action: 'Get the box status',
						description: 'Get the current box and billing status',
					},
					{
						name: 'Stop',
						value: 'stopBrowser',
						action: 'Stop the browser',
						description: 'Stop the running browser and keep its profile for the next run',
					},
				],
				default: 'getBoxStatus',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['page'] } },
				options: [
					{
						name: 'Check',
						value: 'checkPage',
						action: 'Check a page for browser errors',
						description:
							'Find console errors, failed requests, broken images, and layout overflow on a page',
					},
					{
						name: 'Click',
						value: 'click',
						action: 'Click an element',
						description: 'Click a link, button or field and return the page after the click',
					},
					{
						name: 'List Elements',
						value: 'listElements',
						action: 'List the elements of the open page',
						description: 'Return the open page with a fresh ref for every link, button and field',
					},
					{
						name: 'Open URL',
						value: 'openUrl',
						action: 'Open a URL in the browser',
						description:
							'Open a page and return its title, status, text, links, buttons and fields',
					},
					{
						name: 'Read',
						value: 'readPage',
						action: 'Read the open page',
						description: 'Return the plain text of the open page',
					},
					{
						name: 'Scroll',
						value: 'scroll',
						action: 'Scroll the open page',
						description: 'Scroll the open page and return what it shows',
					},
					{
						name: 'Take Screenshot',
						value: 'screenshot',
						action: 'Take a screenshot',
						description: 'Return a picture of the open page as a file',
					},
					{
						name: 'Type Text',
						value: 'typeText',
						action: 'Type text into a field',
						description: 'Replace the text of a field, and press Enter if you want',
					},
				],
				default: 'openUrl',
			},
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				displayOptions: { show: { resource: ['page'], operation: ['checkPage', 'openUrl'] } },
				default: '',
				placeholder: 'https://example.com/',
				required: true,
				description: 'HTTP or HTTPS address to open in the StaticBox browser',
			},
			{
				displayName: 'Ref',
				name: 'ref',
				type: 'string',
				displayOptions: { show: { resource: ['page'], operation: ['click', 'typeText'] } },
				default: '',
				placeholder: 'e12',
				required: true,
				description: 'The ref of the element, as Open URL or List Elements shows it',
			},
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				displayOptions: { show: { resource: ['page'], operation: ['typeText'] } },
				default: '',
				required: true,
				description:
					'The text to type. Sign in to sites in the browser itself instead of sending passwords here.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add option',
				default: {},
				displayOptions: { show: { resource: ['page'], operation: ['typeText'] } },
				options: [
					{
						displayName: 'Press Enter',
						name: 'pressEnter',
						type: 'boolean',
						default: false,
						description: 'Whether to press Enter after typing, for example to search',
					},
				],
			},
			{
				displayName: 'Pixels',
				name: 'pixels',
				type: 'number',
				displayOptions: { show: { resource: ['page'], operation: ['scroll'] } },
				default: 800,
				required: true,
				description: 'How far to scroll down. A negative number scrolls up.',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add option',
				default: {},
				displayOptions: { show: { resource: ['page'], operation: ['screenshot'] } },
				options: [
					{
						displayName: 'Whole Page',
						name: 'fullPage',
						type: 'boolean',
						default: false,
						description: 'Whether to picture the whole page instead of the visible part',
					},
				],
			},
			{
				displayName: 'Put Output File in Field',
				name: 'binaryPropertyName',
				type: 'string',
				displayOptions: { show: { resource: ['page'], operation: ['screenshot'] } },
				default: 'data',
				required: true,
				hint: 'The name of the output binary field to put the file in',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const results: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			const send = async (
				method: 'GET' | 'POST',
				url: string,
				body?: IDataObject,
				picture = false,
			) => {
				const options: IHttpRequestOptions = {
					method,
					baseURL: BASE_URL,
					url,
					json: true,
					timeout: 90_000,
					returnFullResponse: true,
					ignoreHttpStatusErrors: true,
					disableFollowRedirect: true,
				};
				if (body) options.body = body;
				if (picture) options.encoding = 'arraybuffer';
				const answer = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'staticBoxApi',
					options,
				)) as Answer;
				if (answer.statusCode === 200) return answer;
				let problem = answer.body;
				if (picture) {
					try {
						problem = JSON.parse(Buffer.from(problem as ArrayBuffer).toString());
					} catch {
						problem = undefined;
					}
				}
				const details = problem && typeof problem === 'object' ? (problem as IDataObject) : {};
				throw new NodeOperationError(this.getNode(), explain(answer.statusCode, details), {
					itemIndex: i,
				});
			};
			const act = async (action: string, body: IDataObject = {}) =>
				(await send('POST', `/api/browser/${action}`, body)).body as IDataObject;

			try {
				const operation = this.getNodeParameter('operation', i) as string;
				let json: IDataObject = {};

				if (operation === 'openUrl') {
					json = await act('navigate', { url: this.getNodeParameter('url', i) as string });
				} else if (operation === 'checkPage') {
					json = await act('check_page', {
						url: this.getNodeParameter('url', i) as string,
						screenshot: false,
					});
					// A healthy page gives an empty list, so a workflow can test its length.
					if (Array.isArray(json.problems)) {
						json.problems = (json.problems as string[]).filter(
							(problem) => !String(problem).startsWith('none found'),
						);
					}
					delete json.look_for;
				} else if (operation === 'readPage') {
					json = await act('read');
				} else if (operation === 'listElements') {
					json = await act('snapshot');
				} else if (operation === 'click') {
					await act('click', { ref: this.getNodeParameter('ref', i) as string });
					json = await act('snapshot');
				} else if (operation === 'typeText') {
					await act('type', {
						ref: this.getNodeParameter('ref', i) as string,
						value: this.getNodeParameter('text', i) as string,
						submit: this.getNodeParameter('options.pressEnter', i, false) as boolean,
					});
					json = await act('snapshot');
				} else if (operation === 'scroll') {
					await act('scroll', { dy: this.getNodeParameter('pixels', i) as number });
					json = await act('snapshot');
				} else if (operation === 'screenshot') {
					const field = this.getNodeParameter('binaryPropertyName', i) as string;
					const fullPage = this.getNodeParameter('options.fullPage', i, false) as boolean;
					const answer = await send(
						'POST',
						'/api/browser/screenshot',
						{ full_page: fullPage },
						true,
					);
					const type = String(answer.headers['content-type'] ?? '').split(';')[0];
					if (!type.startsWith('image/')) {
						throw new NodeOperationError(
							this.getNode(),
							'StaticBox did not return a picture. Open a page first.',
							{
								itemIndex: i,
							},
						);
					}
					const file = await this.helpers.prepareBinaryData(
						Buffer.from(answer.body as ArrayBuffer),
						type === 'image/png' ? 'page.png' : 'page.jpg',
						type,
					);
					results.push({ json: {}, binary: { [field]: file }, pairedItem: { item: i } });
					continue;
				} else if (operation === 'getBoxStatus') {
					json = (await send('GET', '/api/me')).body as IDataObject;
					delete json.claim_url;
					delete json.pay_url;
				} else if (operation === 'stopBrowser') {
					json = await act('stop');
				}

				results.push({ json, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					results.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [results];
	}
}
