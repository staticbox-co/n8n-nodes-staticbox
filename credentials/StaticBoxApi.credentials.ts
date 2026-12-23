import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class StaticBoxApi implements ICredentialType {
	name = 'staticBoxApi';
	displayName = 'StaticBox API';
	icon: Icon = { light: 'file:../icons/staticbox.svg', dark: 'file:../icons/staticbox.svg' };
	documentationUrl = 'https://github.com/staticbox-co/n8n-nodes-staticbox#connect';
	properties: INodeProperties[] = [
		{
			displayName:
				'No browser yet? <a href="https://staticbox.co/start?ref=n8n_node" target="_blank">Start one free</a>, no card needed. In it, open the menu, choose Connect agent and copy the line. Paste it below.',
			name: 'startNotice',
			type: 'notice',
			default: '',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Start a free browser at staticbox.co, then choose Connect agent and copy the key that starts with sb_',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				// Connect agent copies a whole line. The key is cut out of it.
				Authorization:
					'=Bearer {{ ($credentials.apiKey.match(/sb_[A-Za-z0-9_-]{32}/) || [$credentials.apiKey.trim()])[0] }}',
			},
		},
	};
	test: ICredentialTestRequest = {
		request: { baseURL: 'https://staticbox.co', url: '/api/me', method: 'GET' },
	};
}
