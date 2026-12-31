# Merchant Center CSV kit

Find the products that match a flagged ID or split two feed exports into JSON batches that keep product families together. Both tools run locally for free without an account or API key.

[Try the single-ID check](https://variant-drift-csv.gonzalodbruno.workers.dev/duplicate-variant) · [Try the batch converter](https://variant-drift-csv.gonzalodbruno.workers.dev/)

**Checking store data?** Both n8n examples run on sample data without a store login.

- [Shopify inventory](n8n/README.md#inventory-by-location) · Check each location after a CSV import.
- [Google Ads cart IDs](n8n/README.md#sold-item-ids) · Find sold items missing from your feed.

**Which SKU caused a new duplicate?** [See the saved audit](VARIANT-DRIFT.md#start-with-the-saved-example) to trace a size change to one shirt. For automated checks, the optional [Variant Drift plan](https://rapidapi.com/GonzaloDols/api/variant-drift/pricing) costs **9 USD/month** for up to 1,000 requests. RapidAPI includes 10 GB per billing cycle and charges 1 USD per additional GB, prorated.

<details>
<summary>Can I check 5,000 variants every day on this plan?</summary>

[Open the converter](https://variant-drift-csv.gonzalodbruno.workers.dev/#prepare), choose **Try 5,000 rows with one size change**, then **Inspect the changed pair**. You can compare the request counts in your browser without using the API.

| What you check in this example | Requests over 30 days |
| --- | ---: |
| All 2,500 pairs each day | 34 × 30 = 1,020. The plan stops at 1,000. |
| All pairs once, then one changed pair each day for 29 days | 34 + 29 = 63 |

The second approach assumes you keep a trusted baseline and can identify every changed family. It skips unchanged issues. Your counts depend on family sizes, row lengths and changes. These figures apply to batches from the converter. The optional n8n checks below handle a single request per run.

</details>

**Two exports to compare in n8n?** Download the [Shopify Products ZIP](https://github.com/salodols/merchant-center-csv-kit/releases/download/n8n-v1.0.1/Shopify-n8n.zip) or the [Google Shopping ZIP](https://github.com/salodols/merchant-center-csv-kit/releases/download/n8n-v1.0.1/Google-Shopping-n8n.zip). Each includes sample CSVs, a manual test and the check it calls. The Shopify ZIP also has a size and colour example with `Product Handle`. [Setup and optional API costs](#optional-automation).

[Check Shopify size swaps](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-variant-changes) · The same three sizes can still be in the file after two of them have switched SKUs.

## Investigate a checkout or stock warning

**Google Ads can't match a sold item to Merchant Center.** Look up `COAT` in the report. Two variants share the same group.

[See the 10-ID report](https://cart-lens-kit.gonzalodbruno.workers.dev/)

[Check your cart IDs](n8n/README.md#sold-item-ids)

**Shopify says the import succeeded.** In the n8n example, Denver reached zero as requested. Austin is still four bags short.

[Check stock by location](n8n/README.md#inventory-by-location)

**What if the total looks right?** Try the separate browser example with 12 mugs. Change both fresh counts to six. The total stays at twelve and both gaps disappear.

[Try the 12 mugs](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-inventory-import-check#check)

Both n8n checks run manually. They never write to your store or need a subscription. Read the [setup and privacy notes](n8n/README.md) before pasting data.

**Need a recount slip for the warehouse?** [Make a one-page stock count PDF in n8n with Gotenberg](stock-pdf/README.md). Enter 36 expected and 31 counted to see a shortage of five units. This separate workflow sends the generated HTML to your own private converter. The two CSV checks above work without it.

If you plan to self-host, [estimate monthly hosting costs](https://variant-drift-csv.gonzalodbruno.workers.dev/n8n-hosting-cost) first. Include the converter and database if you run them. The calculator has an optional Railway referral link that can earn me a commission.

## Inspect one product in a browser

1. Extract the entire folder and open `duplicate-variant.html` in a recent desktop browser. Choose **Try a duplicate**. The second medium blue shirt has the same size and color as the first.
2. Select `example-current.csv`, enter `MR-12` and check that ID. A sibling has a color. This product has none. Supply the actual color from the source catalog before drawing conclusions.
3. For real cases, include all siblings in your current export. Retain leading zeros in product IDs. If your browser restricts local scripts, open a terminal in the extracted folder, run `python -m http.server 8123 --bind 127.0.0.1` and visit [the local copy](http://127.0.0.1:8123/duplicate-variant.html). Stop that server with Ctrl+C when finished.

## Prepare a complete comparison

Open `index.html`. Choose a current CSV and optionally an earlier one. Inspect the request estimate, review each batch and download the compact JSON. The browser excludes rows from entire groups that disappeared and shows their count. A missing group can mean either a removal or an incomplete export.

For larger exports use the command line with Node.js 20 or newer. No packages to install.

```sh
node convert.cjs example-previous.csv example-current.csv my-comparison
node test.cjs
```

Choose a **new output folder**. The script will never replace an existing folder. Use a single dash in place of the previous file to build current-only requests. Each JSON file contains at most 150 rows per snapshot and fits in 96 KiB. Check the local manifest for excluded IDs and ignored columns. Do not send the manifest to an API. All of these files may contain business information, so keep them out of public repositories.

## Prepare only changed families

Use a full audit as the initial baseline. For updates, compare consecutive complete exports with the same scope. In the browser select **Changed families only**, or run this command from the extracted kit.

~~~sh
node convert.cjs example-previous.csv example-current.csv updated --changes-only
~~~

The example selects all three NORTE shirts. The unchanged MAR family stays out, including its pre-existing missing color. In the browser, try the 5,000-row example to see a 34-request full feed fall to one request when just a pair is affected. Results vary with the data. A moved or reused ID connects all related families. If nothing has changed, the output folder contains only manifest.json. Do not send an empty batch.

Selection ignores row order, column order, option order and changes to ignored columns. Check the manifest for entire families missing from the new export. Their IDs appear in previousOnlyIds and are excluded from both modes. Each connected family must fit the limits before filtering. Keep a copy of the complete original feeds for future runs. The tool does not store a baseline for you.

Files containing custom option values keep their original batch boundaries. The API limits reports to 256 KiB. If a report is too large, split the input into smaller complete families or shorten long option names consistently across both files.

## Input and matching rules

- UTF-8 CSV or TSV. Comma, semicolon and tab delimiters are accepted. Each file may contain up to 5,000 products and 4 MiB.
- Include `id`, `item_group_id` and all relevant fields from `size`, `color`, `pattern`, `material`, `age_group`, `gender` and `item_group_title`. Use the variant_option cell builder in `variant-option.html`. The kit reads both combined and repeated variant_option columns. Alternatively, split options into separate columns such as `option.RAM` and `option.SSD`.
- Export one language, market, channel and feed label at a time. The checker treats group IDs as case-insensitive. Product IDs and values retain their case. Spaces are trimmed and collapsed during comparisons.
- Check every ignored column. Omitting a distinguishing option may create a false match. A match does not establish that Google will reject your item.
- The converter keeps products linked by group or ID in the same request, including a product that changed groups. Very large linked families cause an error. Reconsider the grouping or remove irrelevant fields before trying again.

## Optional automation

[Variant Drift API reference and saved response](VARIANT-DRIFT.md) · See why NF-03 is the first SKU to check when two blue shirts turn up in the same size. Reading the example is free. Live requests require a paid RapidAPI plan.

**Shopify Products CSV** · [Try the Shopify check and its test workflow](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-variant-changes#automate). Use these when you have handles, stable unique SKUs and option pairs. In the [original](https://variant-drift-csv.gonzalodbruno.workers.dev/shirts-before.csv), `LS-02` is M and `LS-03` is L. In the [proposed file](https://variant-drift-csv.gonzalodbruno.workers.dev/shirts-after.csv), both rows moved and their sizes switched. The free check returns both IDs and keeps the entire family together. Prices and stock are outside the comparison. The samples are for local testing only.

**Google Shopping CSV** · If your n8n workflow already receives grouped product exports, [try the feed check and its test workflow](https://variant-drift-csv.gonzalodbruno.workers.dev/n8n-product-feed#auto). The free path compares up to 5,000 grouped variants per file in your instance. A size change on `NF-03` returns `ready` and keeps all three siblings together. Remove the `MAR` family instead and the workflow returns `membership_changed` with the missing IDs. Neither result authorizes a sync.

**Both download pairs** · Paid mode is off by default. It requires a subscription, a private header credential and an explicit change inside the check. Once enabled, each eligible run sends one request with the affected product families. If the IDs differ, the columns need review or the changed families exceed 150 products on either side or 96 KiB, it sends nothing. Supply your own trusted baseline and handle errors in the parent workflow.

[Variant Drift on RapidAPI](https://rapidapi.com/GonzaloDols/api/variant-drift) compares a complete JSON batch and separates changed fields, new collisions and existing issues. The API is a separate paid service. The local kit never calls it. The external n8n downloads can call it only if you enable paid mode. [See the example and instructions](https://rapidapi.com/GonzaloDols/api/variant-drift/tutorials/check-two-google-shopping-csv-feeds-for-duplicate-variants-before-a-sync).

The [subscription](https://rapidapi.com/GonzaloDols/api/variant-drift/pricing) costs 9 USD per month and stops at 1,000 requests. RapidAPI provides 10 GB of bandwidth per billing cycle and charges the subscriber 1 USD per additional GB, prorated. Review [the bandwidth rules](https://docs.rapidapi.com/docs/connecting-to-an-api) before subscribing. Submit public catalog attributes only.

## License and scope

The local converter, browser tools, sample data, tests and documentation are available under the [MIT License](LICENSE). The paid Variant Drift service and its server code are separate. No subscription is needed to run this repository.

The example reports use fictional products. No customer data is included. This project is independent of Google, Shopify and n8n. The browser and command line tools process files on your device. The optional workflows run in your n8n instance. External links open websites only when you follow them.
