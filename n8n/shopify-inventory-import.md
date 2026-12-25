# A Shopify stock import can balance to the last unit and still be wrong

Twelve bags in the file. Twelve in the export. Which store has them?

| Location | Before | Requested | Observed | Observed minus requested |
|---|---:|---:|---:|---:|
| Austin | 8 | 12 | 8 | −4 |
| Denver | 5 | 0 | 4 | +4 |
| **Both locations** | **13** | **12** | **12** | **0** |

Four units separate each location from its target. Adding up the quantities by SKU hides both differences. A lookup that keeps only the last row also loses a location. Reordering the export changes which one survives.

This is a fictional example. It uses **On hand**, the quantity recorded at a location. If your question is how much a customer can buy, check **Available** separately.

**Try it in your browser.** [Open the free two-location check](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-inventory-import-check#check). It opens with a mug example. Replace the numbers with the bag counts above, in the order **Before, Target, Fresh**.

- Denver — **5, 0, 4**. Enter the zero. A blank would skip Denver.
- Austin — **8, 12, 8**.

You’ll see **+4** in Denver and **−4** in Austin. Change Denver’s Fresh count to **0** and Austin’s to **12**. The total stays at twelve, but now both locations match.

## Reproduce the two discrepancies

Use the [free n8n workflow](stock.json). It runs manually without store access. [Import instructions](README.md#how-to-run-a-check) cover the sample and privacy settings. The small tables below are inputs for this exercise. Keep them out of your store.

In **Paste import and later export**, replace `requested_csv` with these lines.

~~~csv
Handle,Option 1 Value,SKU,Location,Bin name,On hand (current),On hand (new)
canvas-bag,Blue,0007,Austin,A01,8,12
canvas-bag,Blue,0007,Denver,A01,5,0
~~~

Replace `observed_csv` with the later counts. The two rows have swapped places. Both locations happen to call their bin A01.

~~~csv
Handle,Option 1 Value,SKU,Location,Bin name,On hand (current),On hand (new)
canvas-bag,Blue,0007,Denver,A01,4,
canvas-bag,Blue,0007,Austin,A01,8,
~~~

Run the workflow and open **Review stock differences**. Denver comes first. The new count of four differs from both its previous five and the target of zero. Austin still shows eight. The workflow distinguishes **DIVERGED** from **UNCHANGED** because the next check differs.

## What to check before anyone retries

**Austin.** Read the validation email and match its row number to the submitted file. [Shopify checks the expected count](https://help.shopify.com/en/manual/inventory-and-locations/setup/inventory-csv) when you provide the current and new columns. Stock that moved between export and import can make an update fail. Keep the baseline intact while you investigate.

**Denver.** Compare the timestamps for the import, stock adjustments and transfers. A later count of four could follow a successful write to zero and a new receipt of four. Repeating the original import could undo a valid change. The two snapshots alone cannot settle this.

**Both locations.** The key uses the handle, option values, location and bin. A conflicting SKU or a duplicate key goes to review. A location omitted from the export has an unknown count. A blank new quantity requests no change. Zero is an explicit target.

## Change one cell at a time

1. In the later export change Denver from 4 to 0. It becomes **MATCH**. Austin is still four units short.
2. Now change Austin from 8 to 12 in the later export. Both locations match.
3. Duplicate the Austin row in that export. It becomes **AMBIGUOUS**, even though both copies say 12.

For a real check, work in a private n8n instance. Preserve leading zeros, include every applicable option value and use the same locations. Keep buyer and order information out of the workflow. The comparison does not verify bin moves or determine why a quantity changed.

## Try a file with missing and duplicate records

Use the raw text from the [submitted quantities](examples/submitted.csv) and [later export](examples/later.csv) in the same two fields. These are small, fictional inputs for the comparison. Do not upload them to your store.

| What the free workflow shows | Why it matters |
|---|---|
| SKU 0009 shows **+2 in Denver** and **−2 in Austin**. | The target was six Clay mugs in each location. Both snapshots show twelve in total. |
| SKU 0094 is missing from the later export. | Check the selected locations before assuming zero. |
| SKU 0095 has two counts in Denver. | The workflow refuses to pick either row. A last-row lookup would hide this. |
| SKU 0093 has no target. | The observed change from eight to seven is outside the request. |

Of the eleven submitted rows, two align, four differ, four cannot be compared and one has no target. The [replay test](replay-stock.cjs) checks the worked example and this second pair against the free workflow.

## If you need a report to share

Need a paper recount slip for one item? [Download the one-page PDF workflow](../stock-pdf/README.md). Enter the expected and physical counts manually. This separate example needs a private Gotenberg service and sends the generated HTML there. It runs independently of the CSV check.

The workflow above is free under the MIT license. [Open the sample report](https://stockproof-kit.gonzalodbruno.workers.dev/) to see all eleven rows grouped for review.

[Go straight to the two mug rows](https://stockproof-kit.gonzalodbruno.workers.dev/#differences). Austin is record 12 in the request and 11 in the export. Denver is 11 in the request and 12 in the export. Both locations use bin D02, so matching by SKU and bin alone would mix them up.

To try the same example without n8n, [open the free two-location check](https://variant-drift-csv.gonzalodbruno.workers.dev/shopify-inventory-import-check#check). Change both **Fresh** counts to **6**. The total stays at 12 and both locations now match. Select **Restore example** to bring the two discrepancies back.

I also sell [Stockproof for $15](https://automationworkflows.io/product/stockproof-shopify-inventory-check-by-location-for-n8n). It adds an offline CSV file picker, an offset check and a printable report with an exception list. It accepts English All states files up to 5,000 records and 1 MB each. The free workflow here accepts up to 50,000 records within its text limit.

OpenAI Codex created the examples, workflow and tests. Both checks run without a Shopify connection.
