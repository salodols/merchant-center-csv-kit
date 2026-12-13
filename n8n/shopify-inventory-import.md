# A Shopify stock import can balance to the last unit and still be wrong

Twelve bags in the file. Twelve in the export. Which store has them?

| Location | Before | Requested | Observed | Observed minus requested |
|---|---:|---:|---:|---:|
| Austin | 8 | 12 | 8 | −4 |
| Denver | 5 | 0 | 4 | +4 |
| **Both locations** | **13** | **12** | **12** | **0** |

Four units separate each location from its target. Adding up the quantities by SKU hides both differences. A lookup that keeps only the last row also loses a location. Reordering the export changes which one survives.

This is a fictional example. It uses **On hand**, the quantity recorded at a location. If your question is how much a customer can buy, check **Available** separately.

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

The [replay test](replay-stock.cjs) reads these two CSV blocks directly. OpenAI Codex wrote the example and the workflow. The repository also links to a separate paid product for variant attributes. No purchase or API call is involved in this check.
