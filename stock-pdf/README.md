# A one-page stock count from n8n and Gotenberg

The ledger says 36 linen totes. The display rack holds 31. This sample produces a one-page A4 slip with **−5 units**, the original counts and a suggestion to recount. It leaves the store unchanged.

[Download the workflow JSON](https://raw.githubusercontent.com/salodols/merchant-center-csv-kit/main/stock-pdf/Stock-check-to-PDF.json) · [Review all six nodes](Stock-check-to-PDF.json) · [Check discrepancies by location first](../n8n/shopify-inventory-import.md)

## Before importing

You need your own n8n and a Gotenberg service reachable from it. The sample uses the private address `http://gotenberg.railway.internal:3000/forms/chromium/convert/html`. If you already host the two services elsewhere, replace the URL in **Download the PDF** with your trusted internal endpoint. The JSON file is free. Hosting may cost money.

The [two CSV checks](../n8n/README.md) run independently. This separate example makes an HTTP request with the generated HTML to your converter. It has no store credentials and no schedule. You can inspect the complete HTML before sending it.

## Get the PDF

1. Save the linked JSON file. If it opens as text, save it with a `.json` extension.
2. In your own n8n workspace choose **New workflow**. Open the actions menu by the workflow title and choose **Import JSON**. On older versions look for **Import from File**. You can skip the optional assistant connection.
3. Choose **Execute workflow**. In the **Logs** panel select **Download the PDF** and open **Binary → Download**. The first run may take longer while Chromium starts.
4. Open the file. Check for SKU **0172**, 36 expected, 31 counted and **−5 units**. The sign matters. The calculation is physical count minus expected count.

Open **Edit the two counts** to change the two whole numbers. Keep the keys `expected` and `counted` unchanged. The product and location are fixed examples in **Lay out a stock check**. Replace those labels before using your own numbers.

| Expected | Counted | Difference | Message |
|---:|---:|---:|---|
| 36 | 31 | −5 | Recount |
| 0 | 0 | 0 | The counts agree |
| 1 | 13 | +12 | Recount |

## What the converter receives

n8n builds a self-contained HTML page and sends it as a multipart upload named `files`, with the filename `index.html`. Gotenberg returns a PDF to n8n. The file appears in the last node's output. No extra community node or API key is needed.

Keep identifiers as text. Use small whole numbers for the example. Avoid pasting arbitrary HTML or customer data. Your n8n installation can store input data, rendered documents and execution history. Set appropriate retention and access controls before using it with real data.

## If you see an error

- **Connection failed.** Check that n8n and Gotenberg share a private network and that the hostname and port in the final node match the service. Keep the converter private.
- **Request rejected.** Use self-contained HTML with inline CSS. Check the request size and the converter's queue before retrying.
- **The editor is unavailable just after a restart.** Wait for n8n to finish starting and open **Overview → Workflows**. An early request can fail before the editor is ready.

Tested on n8n 3.6.8, Gotenberg 9.16.0 and PostgreSQL 18 with the three synthetic counts above. I restarted n8n, reopened the first workflow and downloaded a fourth report with the same text. This was a small functional test. I haven't measured throughput or tested live store data.
