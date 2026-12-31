# A Shopify stock import can balance to the last unit and still be wrong

Twelve bags in the file. Twelve in the export. Which store has them?

| Store | Target → Fresh | Gap |
|---|---:|---:|
| Austin | 12 → 8 | −4 |
| Denver | 0 → 4 | +4 |
| **Total** | **12 → 12** | **0** |

Before the import, Austin had eight blue bags and Denver had five. You asked for twelve in Austin and zero in Denver. The fresh export shows Austin is four short and Denver has four extra.

[Try these six counts in your browser](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-inventory-import-check?example=bags#check). Change **Fresh** to **0** in Denver and **12** in Austin. The total is still twelve. This time both locations match. **Restore example** brings the gaps back.

These fictional counts use **On hand**. For units a customer can buy, check **Available**.

## Choose a starting point

- **Two rows.** [Follow one SKU in n8n](#reproduce-the-two-discrepancies) with the bag counts above.
- **Nine rows.** The [free n8n workflow](https://raw.githubusercontent.com/salodols/merchant-center-csv-kit/main/n8n/stock.json) already has zero bags in Denver. For four extra bags, change `Denver,A01,0,` to `Denver,A01,4,` in the last line of `observed_csv` and run it again.
- **Eleven rows.** [Open the sample report](https://stockproof-kit.gonzalodbruno.workers.dev/) to see eight rows that need review. The [two free CSVs](#try-a-file-with-missing-and-duplicate-records) add a mug at both stores to the original nine rows.

## Reproduce the two discrepancies

[Import the free n8n workflow](README.md#how-to-run-a-check) in your own private workspace. It runs manually without store access. Keep the sample files out of your store.

Open **Paste import and later export** and replace both fields, including the headers. Use **fixed values** and keep the zeros at the start of `0007`.

**1.** Put the submitted counts in `requested_csv`.

~~~csv
Handle,Option 1 Value,SKU,Location,Bin name,On hand (current),On hand (new)
canvas-bag,Blue,0007,Austin,A01,8,12
canvas-bag,Blue,0007,Denver,A01,5,0
~~~

**2.** Put the fresh export in `observed_csv`. Denver now comes first. Both stores use bin A01.

~~~csv
Handle,Option 1 Value,SKU,Location,Bin name,On hand (current),On hand (new)
canvas-bag,Blue,0007,Denver,A01,4,
canvas-bag,Blue,0007,Austin,A01,8,
~~~

**3.** Run the workflow and open **Review stock differences**. Denver shows **DIVERGED (+4)**. Its count changed from five to four when you requested zero. Austin shows **UNCHANGED (−4)**. You asked for twelve and still have eight.

## What to check before anyone retries

**In Austin**, look for the affected row in the validation email. [Shopify checks the expected count](https://help.shopify.com/en/manual/inventory-and-locations/setup/inventory-csv) when you provide the current and new columns. Stock that moved between export and import can make an update fail. Keep the baseline intact while you investigate.

**In Denver**, compare the times of imports, adjustments and transfers. A later count of four could follow a successful write to zero and a new receipt of four. Repeating the original import could undo a valid change. The two snapshots alone cannot settle this.

The workflow matches the handle, option values, location and bin. A conflicting SKU or a duplicate key goes to review. A location omitted from the export has an unknown count. A blank new quantity requests no change. Zero is an explicit target.

## Change one cell at a time

1. In the later export change Denver from 4 to 0. It becomes **MATCH**. Austin is still four units short.
2. Now change Austin from 8 to 12 in the later export. Both locations match.
3. Duplicate the Austin row in that export. It becomes **AMBIGUOUS**, even though both copies say 12.

For a real check, include every option and use the same locations and bins. Leave customer and order details out. Check bin moves separately.

## Try a file with missing and duplicate records

Open each file as plain text to preserve leading zeros. Paste the header and all eleven rows into the indicated field.

1. [Submitted quantities (raw CSV)](https://raw.githubusercontent.com/salodols/merchant-center-csv-kit/main/n8n/examples/submitted.csv) → `requested_csv`
2. [Later export (raw CSV)](https://raw.githubusercontent.com/salodols/merchant-center-csv-kit/main/n8n/examples/later.csv) → `observed_csv`

Denver has zero blue bags in this export. Look for SKU `0009` to see which counts cancel out.

| What the free workflow shows | Why it matters |
|---|---|
| SKU 0009 shows **+2 in Denver** and **−2 in Austin**. | The target was six Clay mugs in each location. Both snapshots show twelve in total. |
| SKU 0094 is missing from the later export. | Check the selected locations before assuming zero. |
| SKU 0095 has two counts in Denver. | A lookup that keeps only the last row would hide the duplicate. |
| SKU 0093 has no target. | The observed change from eight to seven is outside the request. |

**Eight rows need review.** Four differ from target and four can’t be compared safely. Of the other three, two match and one has no target. The [replay test](replay-stock.cjs) checks the two-row exercise and these files.

[See the two mug rows together](https://stockproof-kit.gonzalodbruno.workers.dev/#differences) or [get the eight rows to review (CSV)](https://stockproof-kit.gonzalodbruno.workers.dev/stockproof-review-sample.csv). Match by the original record number. The workflow sorts by status and the CSV follows the submitted file.

**Watch for `NOT_STOCKED` on SKU 0097.** Target and Fresh are both zero. The workflow shows a difference of zero, but Before was “Not stocked.” The report leaves the difference blank. Verify stocking status in Denver.

## If you need a report to share

The free MIT-licensed workflow checks individual rows. For a quick check without n8n, [try the two mug counts](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-inventory-import-check#check). Set both **Fresh** counts to **6**.

I sell [Stockproof for $15](https://automationworkflows.io/product/stockproof-shopify-inventory-check-by-location-for-n8n) as a one-time purchase. It opens both CSVs offline, groups offsetting differences, and exports a printable report and a CSV of rows to review. You can use it without n8n.

Check file size before buying. The kit takes English **All states** files up to 5,000 records, 60 columns and 1,000,000 bytes each. The free workflow takes up to 50,000 records and 1,000,000 characters per input.

For a paper recount of one item, [try the separate PDF workflow](../stock-pdf/README.md). Enter two counts by hand. It sends HTML to your private Gotenberg service.

OpenAI Codex created the examples, workflow and tests. Both checks run without a Shopify connection.
