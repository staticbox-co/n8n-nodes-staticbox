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
		properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
	};
	test: ICredentialTestRequest = {
		request: { baseURL: 'https://staticbox.co', url: '/api/me', method: 'GET' },
	};
}
