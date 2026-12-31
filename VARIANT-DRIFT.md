# Variant Drift API v1

Find the SKU behind a new duplicate in a Google Shopping feed or Shopify export. The API reads JSON and never changes your store.

[**Check your CSVs for free**](https://variant-drift-csv.gonzalodbruno.workers.dev/#prepare) to count the requests for one run. The converter prepares batches in your browser without calling the API.

[**RapidAPI Basic · $9 USD/month**](https://rapidapi.com/GonzaloDols/api/variant-drift/pricing) has a hard cap of **1,000 requests per billing cycle**. Bandwidth is separate. RapidAPI includes 10 GB and charges $1 per additional GB, prorated.

[Request](#request-body) · [Response](#saved-response) · [First call](#access-and-terms-of-use) · [OpenAPI](https://variant-drift-csv.gonzalodbruno.workers.dev/openapi.json) · [Postman](https://variant-drift-csv.gonzalodbruno.workers.dev/variant-drift.postman_collection.json)

<details>
<summary>Will 5,000 variants fit if I run this every day?</summary>

In the [converter](https://variant-drift-csv.gonzalodbruno.workers.dev/#prepare), select **Try 5,000 rows with one size change**. Keep the 30-run default. These fictional products form 2,500 pairs.

- Comparing the full feed daily for 30 days takes 34 × 30 = **1,020 requests**. The last run would not fit.
- Select **Inspect the changed pair**. A full baseline and 29 updates with one changed pair each take 34 + 29 = **63 requests**. You still have to keep the baseline and check for removals.

Use the second option only if you can track all changes and keep whole product families together. It skips existing problems in untouched families. Try your own exports. Long rows, larger families and retries can raise the count.

</details>

## Start with the saved example

Two blue shirts now have the same size. Which SKU should you investigate first? Each snapshot has five products. Read the saved example below or select **Try 5 example rows** in the [converter](https://variant-drift-csv.gonzalodbruno.workers.dev/#prepare). The CSV sample uses `Blue` and `Rust` where the JSON below uses `azul` and `teja`. Each example keeps its own labels in both snapshots. Mixing the two can make an unchanged color look like an edit.

| SKU | Previous | Current | What to check |
| --- | --- | --- | --- |
| NF-02 | azul, M | azul, M | An unchanged sibling now matches NF-03. |
| NF-03 | azul, L | azul, M | Check the mapping for this SKU first. |
| MR-12 | 41, no color | 41, no color | Another group has a pre-existing gap. |

The API cannot predict Google approval. It reports a new `SAME_VARIANT` for the pair and an `AXIS_CHANGED` for NF-03 alone. Two findings can point to the same change. A missing color on MR-12 already existed. If the original size of NF-03 is correct, restore it in the source and compare again. The missing color will still need separate review.

**Check the duplicate before you automate.** [Open the free single-SKU check](https://variant-drift-csv.gonzalodbruno.workers.dev/duplicate-variant). Choose **Try a duplicate** to see the conflicting shirts. To check a whole feed repeatedly, use the [hosted API](#access-and-terms-of-use).

### Request body

[Download the JSON request](https://variant-drift-csv.gonzalodbruno.workers.dev/audit-request.json). Send JSON only. You can use the [local CSV kit](README.md) to prepare exports.

```json
{
  "previous": [
    {"id":"NF-01","item_group_id":"NORTE","size":"S","color":"azul"},
    {"id":"NF-02","item_group_id":"NORTE","size":"M","color":"azul"},
    {"id":"NF-03","item_group_id":"NORTE","size":"L","color":"azul"},
    {"id":"MR-11","item_group_id":"MAR","size":"40","color":"teja"},
    {"id":"MR-12","item_group_id":"MAR","size":"41"}
  ],
  "current": [
    {"id":"NF-01","item_group_id":"NORTE","size":"S","color":"azul"},
    {"id":"NF-02","item_group_id":"NORTE","size":"M","color":"azul"},
    {"id":"NF-03","item_group_id":"NORTE","size":"M","color":"azul"},
    {"id":"MR-11","item_group_id":"MAR","size":"40","color":"teja"},
    {"id":"MR-12","item_group_id":"MAR","size":"41"}
  ]
}
```

### Saved response

[Download the response](https://variant-drift-csv.gonzalodbruno.workers.dev/audit-response.json). This example was generated with the local audit engine.

```json
{
  "current_count": 5,
  "previous_count": 5,
  "groups": 2,
  "findings": [
    {"code":"SAME_VARIANT","group":"norte","ids":["NF-02","NF-03"],"fields":["color","size"],"status":"new"},
    {"code":"MISSING_AXIS","group":"mar","ids":["MR-12"],"fields":["color"],"status":"existing"},
    {"code":"AXIS_CHANGED","ids":["NF-03"],"fields":["size"],"group":"norte","status":"changed"}
  ],
  "cleared": [],
  "not_comparable": [],
  "superseded": [],
  "added_ids": [],
  "removed_ids": []
}
```

## Access and terms of use

1. To inspect the example without spending money, import the [Postman collection](https://variant-drift-csv.gonzalodbruno.workers.dev/variant-drift.postman_collection.json) into a private workspace. Open the saved response without pressing **Send**.
2. For live calls, review the [terms](https://rapidapi.com/page/terms) and [bandwidth policy](https://docs.rapidapi.com/docs/connecting-to-an-api), then choose **Basic** on [RapidAPI](https://rapidapi.com/GonzaloDols/api/variant-drift/pricing). The repository license covers the documentation and local kit. The API subscription is separate.
3. With an active subscription, send the [sample request](#request-body) once over HTTPS. This counts against the plan. Expect a new duplicate for NF-02 and NF-03 and a size change for NF-03. Check those results before using your own batches.

Use only public product attributes that you have permission to process. Keep customer data, store credentials and personal information out of the body. Never commit your private key. The following is a header template for a paid request, with a placeholder for your key.

```http
POST /v1/audit HTTP/1.1
Host: variant-drift.p.rapidapi.com
X-RapidAPI-Host: variant-drift.p.rapidapi.com
X-RapidAPI-Key: <your private RapidAPI app key>
Content-Type: application/json
```

Use HTTPS at `https://variant-drift.p.rapidapi.com/v1/audit`. Each batch is a separate request. If you have 34 batches and only 14 calls left, wait for the next cycle before starting a full check.

## Prepare a batch

- Provide `current` with 1–150 rows. Include `previous` with up to 150 rows to distinguish existing issues from new ones. The combined UTF-8 body must fit in 96 KiB. Reports are limited to 256 KiB.
- Keep a complete product family together in each snapshot. Use a single market, language, channel and feed label. A partial family can hide duplicates.
- Use stable string IDs in `id`. Match siblings using `item_group_id`. An ID repeated within a snapshot cannot be compared reliably across snapshots. Group identifiers are lowercased for comparison. Case matters for IDs and option values.
- Use `item_group_title`, `color`, `size`, `pattern`, `material`, `gender` and `age_group` as applicable. Supply custom options as up to 30 unique name/value pairs, for example `"variant_option":[{"name":"capacity","value":"1 L"}]`. Leave out other fields, including price and stock.

## Read the report before a sync

1. Check `added_ids`, `removed_ids` and any `REUSED_ID` before assuming the two exports cover the same products.
2. Review `findings`. With one snapshot the status is `current`. With a baseline, findings can be `new`, `existing` or `changed`. Check `GROUP_MOVED` and `AXIS_CHANGED` to locate the source of a change.
3. Review older issues separately. `not_comparable` means a previous ID is missing. `superseded` means the same issue code still affects at least one of the IDs in a different finding. `cleared` lists remaining prior issues that disappeared. A missing SKU is never proof of a fix.

## Handle an error

| HTTP status | Next step |
| --- | --- |
| 400, 405, 415 | Check the JSON, POST method and content type. |
| 401, 403 | Check the RapidAPI host, private key and subscription. |
| 413, 422 | Verify body size, row count and allowed fields. If the report is too large, split between complete families. |
| 429 | Check the plan quota and rate limits before retrying. |
| 5xx | Hold the sync and investigate. A failed request provides no catalog verdict. |

Variant Drift is independent of Google and Shopify.
