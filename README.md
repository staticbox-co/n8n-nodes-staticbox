# StaticBox for n8n

Give your n8n workflows and AI agents a real Chrome browser. It runs in the cloud on a real US home address, keeps your logins between runs, and you can watch it live.

## Install

In n8n, open a workflow, press **+** and search for `StaticBox`. Select it and press **Install node**. This works on n8n Cloud and in self-hosted n8n, and needs an owner or admin account.

If the search does not show StaticBox, install it from npm. This works in self-hosted n8n only: open **Settings > Community nodes > Install** and enter:

```
@staticbox/n8n-nodes-staticbox
```

n8n 3 installs community nodes from npm only when the server runs with `N8N_UNVERIFIED_PACKAGES_ENABLED=true`. Without it, n8n says that the package is not vetted for installation. Set it and restart n8n.

## Connect

1. [Start a free browser](https://staticbox.co/start?ref=n8n_node) and enter your email to keep it for 7 days, no card needed. Without an email it stops after 5 minutes. After the 7 days it is $5 a month.
2. In the browser, open the menu, choose **Connect agent** and press **Create the line to paste** and copy it.
3. In n8n, create a **StaticBox API** credential and paste the line. The node finds the key in it.

## What it does

| Resource | Operation | Result |
| --- | --- | --- |
| Page | Open URL | Title, HTTP status, text, links, buttons and fields. Each element has a ref such as `e12` |
| Page | Read | Plain text of the open page |
| Page | List Elements | The open page again, with fresh refs |
| Page | Click | Clicks the element with a ref and returns the page |
| Page | Type Text | Fills a field, presses Enter if you want, and returns the page |
| Page | Scroll | Scrolls and returns the page |
| Page | Take Screenshot | A picture of the page as a file |
| Page | Check | HTTP status, console errors, failed requests, broken images and problems such as a page wider than the screen |
| Browser | Get Box Status | Plan, browser status and box details |
| Browser | Stop | Stops the browser and keeps its profile |

## Use it in an AI Agent

Import [AI Agent with a StaticBox browser](https://github.com/staticbox-co/n8n-nodes-staticbox/blob/master/examples/ai-agent.json) and choose your StaticBox and model credentials. It has the four tools most agents need: Open URL, Click, Type Text and Read.

Download the file on its GitHub page with **Download raw file**. In a new workflow, open the **...** menu next to its name, choose **Import JSON** and pick the file. If n8n offers its own MCP connector, press **Skip**.

To build your own, add StaticBox as a tool to an **AI Agent** node, once for each operation, and let the model fill in the URL, ref and text.

Then ask, for example: `Open https://news.ycombinator.com and give me the three top stories with their links.`

## Check a page after a deployment

Import [Check a page with StaticBox](https://github.com/staticbox-co/n8n-nodes-staticbox/blob/master/examples/check-page.json) the same way, choose your credential and replace the URL with a page you manage. The page is fine when `status` is 200 and `problems` is empty.

## Protect your margin when a supplier price changes

Import [Protect product margins](https://github.com/staticbox-co/n8n-nodes-staticbox/blob/master/examples/supplier-prices.json) the same way. Every weekday it opens your product pages in the browser where you signed in, reads each price, and emails you the changes. If a new supplier price pushes a product below your minimum margin, a second email proposes the selling price that restores it, and saves it only when you press Approve. It needs a Gemini and an SMTP credential. The yellow note in the workflow has the setup steps and three practice products.

![Workflow that reads supplier prices and asks you to approve new selling prices](https://raw.githubusercontent.com/staticbox-co/n8n-nodes-staticbox/master/examples/supplier-prices.png)

## Sites that need an account

Open your browser at [staticbox.co/box](https://staticbox.co/box) and sign in there. Workflows use the same browser and stay signed in, so passwords do not go through n8n.

One key is one browser, and everyone who can run a workflow with the credential uses it. Give workflows that run at the same time their own browser.

## Compatibility

Tested with n8n 3.7.5. n8n needs outbound HTTPS access to `staticbox.co`.

## Links

[API guide](https://staticbox.co/docs) · [Privacy](https://staticbox.co/privacy) · [Report a problem](https://github.com/staticbox-co/n8n-nodes-staticbox/issues) · hello@staticbox.co

## License

[MIT](LICENSE)
