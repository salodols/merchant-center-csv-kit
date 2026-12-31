# Two CSV checks for store operators

Start with a warning and two tables. Each workflow runs on demand and ends with a review table. Use the examples first. Neither workflow makes an API call or changes your catalog, stock or tags.

**No n8n workspace yet?** [Try the examples offline or compare hosting costs](#what-would-hosting-cost).

## How to run a check

1. Download [the Google Ads workflow](https://raw.githubusercontent.com/salodols/merchant-center-csv-kit/main/n8n/cart.json) or [the Shopify workflow](https://raw.githubusercontent.com/salodols/merchant-center-csv-kit/main/n8n/stock.json). If the browser displays text, save it as a JSON file. You can also download the repository ZIP from **Code**.
2. In your own private n8n workspace create a blank workflow, then choose **Import from File** from the workflow menu. These files use standard nodes, including JavaScript Code nodes. No app credentials are required.
3. Choose **Execute workflow**. Open the last node and switch to **Table**. Try the change described below and run again.
4. To replace the example, open the second node. Replace both strings as **fixed values**. Each must include the header row. Paste comma, semicolon or tab separated text. Use up to 1,000,000 characters per input and keep identifiers as text.

**Privacy.** Your n8n instance can retain pasted data, workflow versions and execution records. Check its storage settings. Only use the product and inventory columns you need. Never paste names, addresses, orders, customer identifiers, keys or tokens. Keep your real data out of this repository.

## Sold item IDs

[View cart.json](cart.json) · [Google Ads diagnostic guide](https://support.google.com/google-ads/answer/16300259?hl=en)

When the same item has a SKU, a variant ID and a country-specific product ID, a plausible match can point to the wrong product. This check compares literal IDs and keeps the evidence for other possible matches separate.

In **Paste sold IDs and catalog** supply a single `item_id` column in `cart_csv` (up to 5,000 rows). Use `id`, optionally `sku` and `variant_id`, in `feed_csv` (up to 50,000 rows). Use a single account and target market. Limit each identifier to 256 characters. Large numbers stay as strings.

| Example | What to check in **Review the unmatched IDs** |
|---|---|
| SHARED | Two products share the same SKU. Expand the details before selecting a product. |
| DUP-1 | The same ID appears with conflicting evidence. A single ID can still be ambiguous. |
| mug-001 | This exact string is missing. Capital letters matter. |
| MUG-001 | Two input rows have an exact match. Change the lowercase example to uppercase and the count rises to three. |

Rows represent supplied identifiers. They do not measure orders or conversions. A current export cannot tell you what was available when a customer paid. Verify the linked account, the purchase payload and the historical product. Keep existing feed IDs stable while you investigate.

### Did the warning go away because the ID was fixed?

[Open the Cart Lens sample report](https://cart-lens-kit.gonzalodbruno.workers.dev/) and find `COAT`. The catalog has `COAT-NAVY` and `COAT-PINE`. If nobody buys a coat next week, the next alert could omit `COAT` even though the catalog still has no exact match.

[Compare two alerts side by side](https://cart-lens-kit.gonzalodbruno.workers.dev/#recheck). In this separate example, the new list has two IDs. Both are in today's feed. Can you close the earlier alert?

You can reproduce the check in the free workflow. Keep this same fictional `feed_csv` for both runs.

```csv
id
000728
COAT-NAVY
MUG-BLUE
TEA-ORCHID
```

**First run.** Paste this earlier list into `cart_csv`. Two of the four distinct IDs come back as `unmatched`. The two mug rows count as one ID.

```csv
item_id
000728
MUG-BLUE
MUG-BLUE
COAT
GIFT-404
```

**Second run.** Replace only `cart_csv` with the newer list.

```csv
item_id
MUG-BLUE
TEA-ORCHID
```

Both rows now say `exact`. But neither `COAT` nor `GIFT-404` was tested in the second run. Keep both open until you verify the original orders, the catalog used at purchase time and the next sale of each variant. Keep `000728` as text so the two leading zeros survive.

If the same item sells in multiple countries, [try the two-market Shopify example](https://variant-drift-csv.gonzalodbruno.workers.dev/sold-item-id#shopify). Select **Fixed ES**, then **By market**. Only use country-prefixed IDs when they match your actual feed. The exercise is free and the page includes a disclosed affiliate link.

You can run both checks for free as often as you like. If you want to compare the two lists side by side, I sell [Cart Lens for $9](https://automationworkflows.io/product/cart-lens-google-ads-to-merchant-center-id-check-for-n8n). It runs offline in your browser and lets you export a CSV or print a report. You pay once.

## Inventory by location

Did each store get the count you asked for? Compare the CSV you submitted to Shopify with a fresh **All states** export for the same locations.

[View stock.json](stock.json)

[Set up the workflow](#how-to-run-a-check)

**Try the included example.** Run the workflow and open **Review stock differences**. Find the two rows for the blue bag, SKU `0007`, bin A01.

- **Austin** still has 8 bags. You asked for 12. The gap is −4 and the result is `UNCHANGED`.
- **Denver** went from 5 to 0 as requested. The gap is 0 and the result is `MATCH`.

In **Paste import and later export**, change the Austin count for that bag in `observed_csv` from 8 to 12. Run the workflow again. Both locations should match.

**Can two errors cancel out?** In this separate example the two stores have 12 bags between them. One is four short.

[Try the 12 bags](shopify-inventory-import.md)

**Use your own files.** Paste the submitted rows into `requested_csv` and the fresh export into `observed_csv`. Keep the original quantities in the submitted file and leave new counts empty in the fresh export. Limit each table to 50,000 rows.

Use the English columns Handle, Option 1 Value, every other applicable option value, SKU, Location, Bin name, On hand (current) and On hand (new).

[Shopify CSV instructions](https://help.shopify.com/en/manual/inventory-and-locations/setup/inventory-csv)

A blank target means no count was requested. Differences are observed minus target. Check skipped rows, orders and transfers before acting. A match cannot establish why stock moved. This workflow does not validate bin moves.

**Want a report to share?** The free files include a missing SKU, a repeated count and two warehouse discrepancies that cancel out. Run them through this workflow and compare the results with the HTML report from Stockproof, my optional $15 tool. You can read the sample for free.

[Get the two free CSVs](shopify-inventory-import.md#try-a-file-with-missing-and-duplicate-records)

[View the sample report](https://stockproof-kit.gonzalodbruno.workers.dev/)

## When the same feed breaks again

If the IDs look right but two colors or sizes have become indistinguishable, [check one product family for free](https://variant-drift-csv.gonzalodbruno.workers.dev/duplicate-variant). For ongoing checks before publishing, [prepare two complete snapshots locally](../README.md#prepare-a-complete-comparison). The separate [Variant Drift API](https://rapidapi.com/GonzaloDols/api/variant-drift) compares variant attributes across snapshots. It does not reconcile stock or purchase events. [Pricing and bandwidth limits](../README.md#optional-automation).

## What would hosting cost?

These checks run when you start them. If you already have a private n8n workspace, try the sample there. To check that the examples work without a hosting account, [run them locally with Node.js](#reproduce-the-checks). The script prints a short test summary. Open the last node in n8n to see the full table.

For a separate n8n instance, [estimate the monthly cost](https://variant-drift-csv.gonzalodbruno.workers.dev/n8n-hosting-cost). Include the database and any workers. The example uses hypothetical monthly averages. I haven't measured these workflows on a hosted server.

Already paying for Railway? Try this example to see how much extra memory fits in the Hobby plan's [monthly minimum](https://docs.railway.com/pricing/plans).

1. Select **Memory only**, then **Already on Railway**. This sets CPU, storage and traffic to zero so you can test memory on its own.
2. Leave **Existing usage** at **4** USD and enter **0.1** GB in **Average memory**. That adds one dollar of usage. **Bill after** stays at **5.00 USD**.
3. Change **Average memory** to **0.15** GB. **Bill after** rises to **5.50 USD**, an extra **0.50 USD** per month.

For your own estimate, enter your current usage before the plan minimum and include all additional resources.

The calculator includes an optional Railway referral link. I may earn a commission if you sign up through it and become a paying customer.

## Reproduce the checks

Both workflows were imported and executed in local n8n 2.49.9 on Windows. The examples, one change per example and invalid headers were tested with synthetic data. Cloud environments and live stores were not tested.

With Node.js 20 or later, run `node n8n/check.cjs` from the repository root to replay the examples offline. The script checks the fingerprints of the two supplied files before running their JavaScript. No dependencies are required.

[MIT license](../LICENSE).
