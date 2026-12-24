const assert = require('node:assert/strict');
const { test } = require('node:test');
const { StaticBox, explain } = require('../dist/nodes/StaticBox/StaticBox.node.js');
const { StaticBoxApi } = require('../dist/credentials/StaticBoxApi.credentials.js');

const KEY = 'secret-key';

/** Runs the node with canned answers and records what it sent. */
async function run(parameters, answers, continueOnFail = false) {
	const sent = [];
	const context = {
		getInputData: () => [{ json: {} }],
		getNode: () => ({ name: 'StaticBox', type: 'staticBox', typeVersion: 1 }),
		continueOnFail: () => continueOnFail,
		getNodeParameter: (name, _i, fallback) => (name in parameters ? parameters[name] : fallback),
		helpers: {
			httpRequestWithAuthentication: async (credential, options) => {
				assert.equal(credential, 'staticBoxApi');
				sent.push([options.method, options.baseURL + options.url, options.body]);
				return answers.shift();
			},
			prepareBinaryData: async (data, fileName, mimeType) => ({ data: data.toString('base64'), fileName, mimeType }),
		},
	};
	const [items] = await new StaticBox().execute.call(context);
	return { sent, items };
}
const ok = (body, headers = {}) => ({ statusCode: 200, headers, body });

test('the node and its credential use one fixed address', () => {
	const node = new StaticBox().description;
	const credential = new StaticBoxApi();
	assert.equal(node.usableAsTool, true);
	assert.equal(node.credentials[0].name, credential.name);
	assert.equal(credential.test.request.baseURL, 'https://staticbox.co');
	assert.equal(credential.properties.find(({ name }) => name === 'apiKey').typeOptions.password, true);
});

test('every operation reaches its action', async () => {
	const at = (action) => `https://staticbox.co/api/browser/${action}`;
	const cases = [
		[{ operation: 'openUrl', url: 'https://example.com/' }, [['POST', at('navigate'), { url: 'https://example.com/' }]]],
		[{ operation: 'checkPage', url: 'https://example.com/' }, [['POST', at('check_page'), { url: 'https://example.com/', screenshot: false }]]],
		[{ operation: 'readPage' }, [['POST', at('read'), {}]]],
		[{ operation: 'listElements' }, [['POST', at('snapshot'), {}]]],
		[{ operation: 'click', ref: 'e2' }, [['POST', at('click'), { ref: 'e2' }], ['POST', at('snapshot'), {}]]],
		[{ operation: 'typeText', ref: 'e3', text: 'hi' }, [['POST', at('type'), { ref: 'e3', value: 'hi', submit: false }], ['POST', at('snapshot'), {}]]],
		[{ operation: 'scroll', pixels: -200 }, [['POST', at('scroll'), { dy: -200 }], ['POST', at('snapshot'), {}]]],
		[{ operation: 'getBoxStatus' }, [['GET', 'https://staticbox.co/api/me', undefined]]],
		[{ operation: 'stopBrowser' }, [['POST', at('stop'), {}]]],
	];
	const listed = new StaticBox().description.properties.filter(({ name }) => name === 'operation').flatMap(({ options }) => options.map(({ value }) => value));
	assert.deepEqual([...cases.map(([p]) => p.operation), 'screenshot'].sort(), listed.sort());
	for (const [parameters, expected] of cases) {
		const { sent, items } = await run(parameters, expected.map(() => ok({ done: true })));
		assert.deepEqual(sent, expected, parameters.operation);
		assert.deepEqual(items, [{ json: { done: true }, pairedItem: { item: 0 } }]);
	}
});

test('a healthy page has no problems and a broken one keeps them', async () => {
	const check = async (problems) => (await run({ operation: 'checkPage', url: 'https://example.com/' }, [ok({ status: 200, problems, look_for: ['x'] })])).items[0].json;
	assert.deepEqual(await check(['none found automatically: look at the screenshot']), { status: 200, problems: [] });
	assert.deepEqual(await check(['1 broken image(s)']), { status: 200, problems: ['1 broken image(s)'] });
});

test('the box status leaves private links out', async () => {
	const { items } = await run({ operation: 'getBoxStatus' }, [ok({ plan: 'trial', claim_url: KEY, pay_url: KEY })]);
	assert.deepEqual(items[0].json, { plan: 'trial' });
});

test('a screenshot becomes a file', async () => {
	const { items } = await run({ operation: 'screenshot', binaryPropertyName: 'data' }, [ok(Buffer.from('jpg'), { 'content-type': 'image/jpeg' })]);
	assert.deepEqual(items[0].binary.data, { data: Buffer.from('jpg').toString('base64'), fileName: 'page.jpg', mimeType: 'image/jpeg' });
});

test('an error says how to go on and repeats no private link', async () => {
	const body = { error: 'registration_required', message: `See https://staticbox.co/claim?t=${KEY}`, claim_url: `https://staticbox.co/claim?t=${KEY}` };
	const answer = { statusCode: 403, headers: {}, body };
	await assert.rejects(run({ operation: 'readPage' }, [answer]), /enter your email to go on free for 7 days/);
	const { items } = await run({ operation: 'readPage' }, [answer], true);
	assert.ok(!JSON.stringify(items).includes(KEY));
	assert.ok(!explain(422, { message: body.message }).includes(KEY));
	const picture = { ...answer, body: Buffer.from(JSON.stringify(body)) };
	await assert.rejects(run({ operation: 'screenshot', binaryPropertyName: 'data' }, [picture]), /free for 7 days/);
	assert.match(explain(402, {}), /used up/);
	assert.match(explain(401, {}), /does not know this API key/);
	assert.match(explain(422, { message: 'take a new snapshot and use a current ref' }), /List Elements/);
	assert.match(explain(502, {}), /502/);
});

test('the node shows up in the search of the nodes panel', () => {
	// n8n keeps nodes of the category AI out of the normal search.
	const { codex } = new StaticBox().description;
	assert.ok(!codex.categories.includes('AI'));
	for (const word of ['browser', 'login', 'session', 'cookies']) assert.ok(codex.alias.includes(word), word);
});
