# Airtable

Airtable is a hosted service for managing information in tables. A workspace contains **bases**, and a base holds related tables such as Inventory and Suppliers. Rows are records, with named fields like `Item` and `Quantity`. The plugin exposes Airtable’s JavaScript client to a DeskMVC main-process model.

## Why use it

A team can maintain its inventory in Airtable while a DeskMVC app gives staff a focused view of what needs restocking. Staff can change quantities in Airtable and see the current numbers the next time they refresh the desktop view. This works well when people already use Airtable to share and edit the same records. The app needs a network connection to read current data.

## Install

Run this from your DeskMVC app directory.

```sh
npm install @deskmvc/airtable
```

## Set up an inventory table

1. In Airtable, create an `Inventory` table with an `Item` field and a numeric `Quantity` field. Try three rows: Notebook with 4, Pencil with 2, and Binder with 12.
2. Find the base ID in the base’s API documentation or URL. It begins with `app`.
3. Create a personal access token with the `data.records:read` scope and give it access to that base. Keep it in the main process. Call the model from a DeskMVC controller action. It retrieves the token with `getSecret("airtable-token")` and DeskMVC stores it in the system keychain. [Airtable’s token setup guide](https://support.airtable.com/articles/9934989703-creating-personal-access-tokens)

## Show which items need restocking

This model asks Airtable for items with a recorded quantity below five, sorted from lowest to highest. It returns only the fields the renderer needs.

```ts
import { Airtable } from "@deskmvc/airtable";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function listLowStock(baseId: string) {
  const token = await getSecret("airtable-token");
  const base = new Airtable({ apiKey: token, requestTimeout: 15_000 }).base(baseId);
  const records = await base("Inventory")
    .select({
      fields: ["Item", "Quantity"],
      filterByFormula: "AND(COUNT({Quantity}) > 0, {Quantity} < 5)",
      sort: [{ field: "Quantity", direction: "asc" }],
      maxRecords: 5,
    })
    .firstPage();

  return records.map((record) => ({
    id: record.id,
    item: record.get("Item"),
    quantity: record.get("Quantity"),
  }));
}
```

With the sample data, the result contains Pencil at 2 and Notebook at 4, in that order. Binder is above the cutoff. A recorded quantity of zero still qualifies, while a blank quantity does not. Keep the record IDs if the view later needs to link back to Airtable or edit a specific record.

## Adapt the query

- For a preview, keep the cap at five. For a longer list, change the cap and use the SDK’s pagination methods to load additional records.
- Match the table and field names to your base. If a request fails, check that the token has access to the correct base and that the table name or ID is correct.
- For edits, first decide which actions the desktop app should allow. Airtable requires the `data.records:write` scope and the account’s underlying edit permission to change records. [Airtable JavaScript client](https://github.com/airtable/airtable.js/)
