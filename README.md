# Viboo E-commerce Backend

Viboo is an e-commerce backend built with **Node.js, Express, Prisma,
and PostgreSQL**. This document explains the database structure,
relationships, product setup requirements, and the API sequence for
creating a product with attributes, options, variants, pricing, images,
and inventory.

> **Implementation note:** This README documents the schema and API flow
> established in the project so far. Prisma relation field names matter:
> use the names in `schema.prisma` exactly. For example, `Product`
> exposes `brand`, `categories`, `productAttributes`, `productOptions`,
> `productVariants`, and `productImages`; `ProductVariant` exposes
> `productPrices`, `productImages`, and `inventories`.

---

## 1. Technology stack

- Node.js
- Express 5
- PostgreSQL 16 (Docker)
- Prisma ORM 7
- JavaScript (CommonJS)
- REST Client for VS Code (`.http` file)

## 2. Local development setup

### PostgreSQL Docker service

The current PostgreSQL container configuration:

Setting Value

---

Container `viboo-postgres`
Image `postgres:16`
Database `viboo_db`
User `viboo_user`
Port `5432`

Example `.env` connection string:

```env
DATABASE_URL="postgresql://viboo_user:viboo_password@localhost:5432/viboo_db?schema=public"
```

Keep real credentials in `.env`; do not commit production secrets.

### Prisma schema and generated client

- Schema file: `prisma/schema.prisma`
- Prisma config: `prisma7.config.ts`
- Generated client output: `src/generated/prisma`

The schema uses PostgreSQL through Prisma's datasource configuration.
After changing models:

```bash
npx prisma migrate dev --name describe_your_change
npx prisma generate
```

If only the generated client needs refreshing and no schema migration is
needed:

```bash
npx prisma generate
```

Restart the Node server after regenerating the client.

### Start the application

```bash
npm run dev
```

The examples in this document assume the server runs at:

```text
http://localhost:5000
```

If your server uses another port, update the base URL in
`viboo-apis.http`.

---

## 3. Database schema overview

The database is organized around a product catalogue. Supporting records
such as brands, categories, attributes, options, and warehouses are
created before or alongside the product. A product can then have
multiple variants, and each variant can have its own price, images, and
inventory.

### Main models

---

Model Purpose

---

`Brand` Brand/manufacturer information

`Category` Product categories and parent-child
category hierarchy

`Attribute` Defines a reusable product
attribute, such as Fabric or RAM

`AttributeValue` Allowed values for a SELECT
attribute, such as Cotton or Denim

`CategoryAttribute` Assigns attributes to categories
and stores category-specific
settings

`Product` Main product record

`ProductCategory` Connects products to categories and
marks the primary category

`ProductAttributeValue` Stores an attribute value selected
or entered for a product

`ProductOption` Defines variant dimensions for a
product, such as Size or Color

`ProductOptionValue` Stores the choices available for a
product option

`ProductVariant` A sellable combination of option
values, with its own SKU

`VariantOptionValue` Connects a variant to its selected
option values

`ProductPrice` Stores price information for a
variant

`ProductImage` Stores product-level or
variant-level image references

`Warehouse` A stock storage location

`Inventory` Stock quantity for a variant in a
warehouse

`InventoryMovement` Records stock changes and
stock-related events

`Discount` Defines a discount or promotion

`DiscountProduct` Connects discounts to products

`DiscountCategory` Connects discounts to categories

`Customer` Customer record used by discount
usage

`DiscountUsage` Tracks customer use of discounts

---

### Relationship diagram

The diagram below shows the main catalogue and inventory relationships.
It is a conceptual relationship map; the exact scalar fields,
optionality, delete rules, and relation names are defined in
`prisma/schema.prisma`.

```mermaid
erDiagram
    BRAND ||--o{ PRODUCT : brands
    PRODUCT ||--o{ PRODUCT_CATEGORY : categorized_as
    CATEGORY ||--o{ PRODUCT_CATEGORY : contains
    CATEGORY ||--o{ CATEGORY : parent_child

    CATEGORY ||--o{ CATEGORY_ATTRIBUTE : configures
    ATTRIBUTE ||--o{ CATEGORY_ATTRIBUTE : assigned_to
    ATTRIBUTE ||--o{ ATTRIBUTE_VALUE : has_values

    PRODUCT ||--o{ PRODUCT_ATTRIBUTE_VALUE : has
    ATTRIBUTE ||--o{ PRODUCT_ATTRIBUTE_VALUE : describes
    ATTRIBUTE_VALUE o|--o{ PRODUCT_ATTRIBUTE_VALUE : selected_value

    PRODUCT ||--o{ PRODUCT_OPTION : defines
    PRODUCT_OPTION ||--o{ PRODUCT_OPTION_VALUE : offers
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT_VARIANT ||--o{ VARIANT_OPTION_VALUE : selects
    PRODUCT_OPTION_VALUE ||--o{ VARIANT_OPTION_VALUE : selected_in

    PRODUCT_VARIANT ||--o{ PRODUCT_PRICE : priced_by
    PRODUCT ||--o{ PRODUCT_IMAGE : displays
    PRODUCT_VARIANT o|--o{ PRODUCT_IMAGE : variant_images

    PRODUCT_VARIANT ||--o{ INVENTORY : stocked_as
    WAREHOUSE ||--o{ INVENTORY : stores
    INVENTORY ||--o{ INVENTORY_MOVEMENT : movement_history

    DISCOUNT ||--o{ DISCOUNT_PRODUCT : applies_to
    PRODUCT ||--o{ DISCOUNT_PRODUCT : discounted_by
    DISCOUNT ||--o{ DISCOUNT_CATEGORY : applies_to
    CATEGORY ||--o{ DISCOUNT_CATEGORY : discounted_by
    CUSTOMER ||--o{ DISCOUNT_USAGE : uses
    DISCOUNT ||--o{ DISCOUNT_USAGE : redeemed_as
```

### Relationship explanations

#### Brand and Product

- One brand can have many products.
- A product can be connected to a brand.
- The Prisma relation field on `Product` is `brand`.
- In a nested create, connect an existing brand using
  `brand: { connect: { id: brandId } }`.

#### Category and Product

- Categories support a parent-child hierarchy using the self-relation
  `CategoryHierarchy`.
- A product can belong to multiple categories.
- `ProductCategory` is the join model between `Product` and
  `Category`.
- `ProductCategory.isPrimary` identifies the product's primary
  category.
- The Prisma relation field on `Product` is `categories`.

#### Category and Attribute

- Attributes are reusable definitions, such as Fabric, Color, RAM, or
  Storage.
- `CategoryAttribute` assigns an attribute to a category.
- It can store category-specific settings such as `isRequired`,
  `isFilterable`, and `sortOrder`.
- Example: Clothing can use Fabric and Size, while Electronics can use
  RAM and Storage.

#### Attribute and AttributeValue

- An `Attribute` can have many `AttributeValue` records.
- SELECT attributes use predefined values. Example: Fabric → Cotton,
  Polyester, Denim.
- `AttributeValue` values are scoped to their parent attribute. The
  schema has a unique constraint on `[attributeId, slug]`.

#### Product and ProductAttributeValue

- `ProductAttributeValue` connects a product to an attribute and,
  where applicable, a selected `AttributeValue`.
- It also supports typed values such as `valueText`, `valueNumber`,
  and `valueBoolean`.
- For a SELECT attribute, store the selected `attributeValueId`.
- For TEXT, NUMBER, and BOOLEAN attributes, use the matching typed
  value field.

#### Product options and variants

- `ProductOption` defines a variant dimension, such as Size or Color.
- `ProductOptionValue` stores the values for that option.
- `ProductVariant` represents one sellable combination and has its own
  SKU.
- `VariantOptionValue` links a variant to the selected option values.
- Example: `S / Black` is one variant; `M / Black` is another.

#### Variant price, images, and inventory

- A variant can have multiple `ProductPrice` records, allowing price
  history or effective periods.
- `ProductImage` can be attached to the product generally or to a
  specific variant.
- `Inventory` connects a variant to a warehouse and stores `quantity`
  and `reservedQuantity`.
- Available stock is `quantity - reservedQuantity`.
- `InventoryMovement` records stock events such as PURCHASE, SALE,
  RETURN, RESTOCK, ADJUSTMENT, RESERVED, and RELEASED.

#### Discounts

- `DiscountProduct` connects a discount to specific products.
- `DiscountCategory` connects a discount to categories.
- `DiscountUsage` tracks discount use by customers.
- The current `DiscountUsage.orderId` is a string field; it is not yet
  linked to an Order model.

---

## 4. What is required before creating a product?

The product creation process uses a few supporting records. Create these
first:

---

Requirement Required? Why

---

Brand If the product has a brand Connects the product
to a brand

Category Yes for the current create Product is assigned
API to one or more
categories

Category attributes Needed for category-driven Defines which
attribute forms attributes apply to
the category

Attribute values For SELECT attributes Provides selectable
values such as Cotton
or Denim

Warehouse Needed when adding stock Defines where
inventory is stored

Product options Only if the product has Defines dimensions
variants such as Size and
Color

Option values Only if the product has Defines choices such
variants as S, M, L and Black,
White

Variant prices Needed to sell variants Stores selling price
and optional
compare-at price

Images Recommended for storefront Stores image URLs and
display alt text

Inventory Needed for stock tracking Stores stock by
variant and warehouse

---

A simple product without variants may not need options or variant
combinations, depending on the storefront and the exact product rules
you decide to enforce.

---

## 5. Complete product creation flow

The recommended sequence is:

```mermaid
flowchart TD
    A[Create Brand] --> C[Create Category]
    B[Create Attributes] --> D[Create Attribute Values]
    C --> E[Assign Attributes to Category]
    D --> E
    E --> F[Create Product]
    A --> F
    C --> F
    F --> G[Assign Product Attribute Values]
    F --> H[Create Product Options]
    H --> I[Create Option Values]
    I --> J[Create Product Variants]
    J --> K[Add Variant Prices]
    F --> L[Add Product Images]
    J --> M[Add Variant Images if needed]
    W[Create Warehouse] --> N[Add Variant Inventory]
    J --> N
```

### Step 1 --- Create a brand

**Endpoint**

```http
POST /api/brands
```

**Request**

```json
{
  "name": "Viboo",
  "slug": "viboo",
  "logoUrl": "https://example.com/viboo-logo.png"
}
```

Save the returned brand `id`. You will use it when creating a product.

If your GET brands route is registered, you can list brands:

```http
GET /api/brands
```

### Step 2 --- Create categories

**Endpoint**

```http
POST /api/categories
```

**Request**

```json
{
  "name": "Clothing",
  "slug": "clothing",
  "description": "Clothing and apparel",
  "imageUrl": "https://example.com/clothing.jpg"
}
```

You can create a child category by supplying its parent ID:

```json
{
  "name": "Men T-Shirts",
  "slug": "men-t-shirts",
  "description": "Men's T-shirts",
  "parentId": "PARENT_CATEGORY_ID"
}
```

Save the category ID that you want to assign to the product.

### Step 3 --- Create attributes

**Endpoint**

```http
POST /api/attributes
```

**Request**

```json
{
  "name": "Fabric",
  "slug": "fabric",
  "dataType": "SELECT",
  "isFilterable": true,
  "isSearchable": true
}
```

The supported attribute types in the current schema are:

Type Example Value storage

---

`TEXT` Fit = Regular `valueText`
`NUMBER` RAM = 8 `valueNumber`
`BOOLEAN` Waterproof = true `valueBoolean`
`SELECT` Fabric = Cotton `attributeValueId`

### Step 4 --- Create values for SELECT attributes

**Endpoint**

```http
POST /api/attributes/:attributeId/values
```

**Request**

```json
{
  "values": ["Cotton", "Polyester", "Denim", "Linen"]
}
```

The API generates slugs from the values, for example `Polyester` →
`polyester`. Save the returned attribute value IDs (or retrieve them
through an attribute read API if one is added).

### Step 5 --- Assign attributes to a category

**Endpoint**

```http
POST /api/categories/:categoryId/attributes
```

**Request**

```json
{
  "attributes": [
    {
      "attributeId": "FABRIC_ATTRIBUTE_ID",
      "isRequired": true,
      "isFilterable": true
    }
  ]
}
```

This tells the application that Fabric is relevant to this category.
Repeat for other category attributes such as Size, Color, Gender, or
Pattern.

### Step 6 --- Create a warehouse

**Endpoint**

```http
POST /api/warehouses
```

**Request**

```json
{
  "name": "Main Warehouse",
  "code": "WH-001",
  "address": "Indore, Madhya Pradesh, India"
}
```

Save the warehouse ID for inventory creation.

### Step 7 --- Create the basic product

**Endpoint**

```http
POST /api/products
```

**Request**

```json
{
  "name": "Men Cotton T-Shirt",
  "slug": "men-cotton-t-shirt",
  "description": "Premium cotton regular fit t-shirt",
  "productType": "PHYSICAL",
  "status": "DRAFT",
  "brandId": "BRAND_ID",
  "isFeatured": false,
  "categoryIds": ["CATEGORY_ID"]
}
```

The current controller creates:

1.  The `Product` record.
2.  Its brand relation.
3.  Its category relation(s) through `ProductCategory`.
4.  The first category is marked as primary.

Save the returned product ID.

### Step 8 --- Assign product attribute values

**Endpoint**

```http
POST /api/products/:productId/attributes
```

**SELECT example**

```json
{
  "attributes": [
    {
      "attributeId": "FABRIC_ATTRIBUTE_ID",
      "attributeValueId": "COTTON_ATTRIBUTE_VALUE_ID"
    }
  ]
}
```

For typed attributes, send the corresponding value field instead:

```json
{
  "attributes": [
    {
      "attributeId": "FIT_ATTRIBUTE_ID",
      "valueText": "Regular"
    },
    {
      "attributeId": "WEIGHT_ATTRIBUTE_ID",
      "valueNumber": 250
    },
    {
      "attributeId": "WATERPROOF_ATTRIBUTE_ID",
      "valueBoolean": false
    }
  ]
}
```

Only send the field that matches the attribute's data type. The current
controller accepts the typed fields and optional `attributeValueId`.

### Step 9 --- Create product options

Options define the dimensions used to create variants.

**Endpoint**

```http
POST /api/products/:productId/options
```

**Request**

```json
{
  "options": [{ "name": "Size" }, { "name": "Color" }]
}
```

The current controller generates a slug from each option name. Save the
returned option IDs. The current `createMany` response returns a count,
not the created option records, so use a database query or add a GET
options endpoint to retrieve the IDs.

### Step 10 --- Create option values

**Endpoint**

```http
POST /api/products/options/:optionId/values
```

For Size:

```json
{
  "values": ["S", "M", "L", "XL"]
}
```

For Color:

```json
{
  "values": ["Black", "White", "Blue"]
}
```

The current controller generates slugs and sort order for each value. It
returns a count, not the created value IDs. Retrieve the IDs before
creating variants.

### Step 11 --- Create product variants

A variant is a unique combination of option values. For example:

- S / Black
- M / Black
- L / White

**Endpoint**

```http
POST /api/products/:productId/variants
```

**Request**

```json
{
  "variants": [
    {
      "sku": "TSH-S-BLK",
      "optionValueIds": ["SIZE_S_VALUE_ID", "COLOR_BLACK_VALUE_ID"]
    },
    {
      "sku": "TSH-M-BLK",
      "optionValueIds": ["SIZE_M_VALUE_ID", "COLOR_BLACK_VALUE_ID"]
    },
    {
      "sku": "TSH-L-WHT",
      "optionValueIds": ["SIZE_L_VALUE_ID", "COLOR_WHITE_VALUE_ID"]
    }
  ]
}
```

The controller creates each `ProductVariant` and its related
`VariantOptionValue` records. Each variant should have a unique SKU.

### Step 12 --- Add a price to each variant

**Endpoint**

```http
POST /api/products/variants/:variantId/prices
```

**Request**

```json
{
  "price": 499,
  "compareAtPrice": 799,
  "currency": "INR"
}
```

- `price`: selling price.
- `compareAtPrice`: reference/original price shown for comparison.
- `currency`: currency code.

Repeat for each variant if prices differ.

### Step 13 --- Add product images

**Endpoint**

```http
POST /api/products/:productId/images
```

**Request**

```json
{
  "images": [
    {
      "url": "https://example.com/tshirt-front.jpg",
      "altText": "T-shirt front view"
    },
    {
      "url": "https://example.com/tshirt-back.jpg",
      "altText": "T-shirt back view"
    }
  ]
}
```

The current API stores image URLs; it does not upload image files.
Upload files to a storage provider (for example, Cloudinary or S3)
separately, then save the returned URL.

The schema also supports variant-specific images through the optional
variant relation, but a dedicated variant-image endpoint has not yet
been implemented.

### Step 14 --- Add inventory for each variant

**Endpoint**

```http
POST /api/products/variants/:variantId/inventory
```

**Request**

```json
{
  "warehouseId": "WAREHOUSE_ID",
  "quantity": 100
}
```

Repeat for each variant and warehouse combination.

Inventory concepts:

```text
Available stock = quantity - reservedQuantity
```

For example, if `quantity = 100` and `reservedQuantity = 10`, available
stock is 90.

---

## 6. Read product data

### Get one product with its related data

```http
GET /api/products/:productId
```

The current details query includes:

- Brand
- Categories
- Product attributes and selected attribute values
- Product options and option values
- Product variants
- Variant option selections
- Variant prices
- Product and variant images
- Inventory and warehouse information

### List products

```http
GET /api/products
```

Current supported query parameters:

Parameter Example

---

`page` `page=1`
`limit` `limit=10`
`search` `search=tshirt`
`status` `status=ACTIVE`
`categoryId` `categoryId=CATEGORY_ID`
`attributes` `attributes=fabric:cotton,color:black`

Examples:

```http
GET /api/products?page=1&limit=10
GET /api/products?search=tshirt
GET /api/products?status=ACTIVE
GET /api/products?categoryId=CATEGORY_ID
GET /api/products?attributes=fabric:cotton
GET /api/products?categoryId=CATEGORY_ID&attributes=fabric:cotton,color:black
```

The current attribute filter implementation supports SELECT attribute
values and combines multiple selected filters with AND logic. Numeric
range filtering and price sorting are future enhancements, not part of
the current implementation.

---

## 7. API inventory

The following endpoints have been added during the current
implementation.

---

Method Endpoint Purpose

---

`POST` `/api/brands` Create a brand

`GET` `/api/brands` List brands, if route
is registered

`POST` `/api/categories` Create a category

`POST` `/api/categories/:categoryId/attributes` Assign attributes to a
category

`POST` `/api/attributes` Create an attribute

`POST` `/api/attributes/:attributeId/values` Create attribute values

`POST` `/api/warehouses` Create a warehouse

`POST` `/api/products` Create a product

`GET` `/api/products` List/search/filter
products

`GET` `/api/products/:productId` Get product details

`POST` `/api/products/:productId/attributes` Add product attribute
values

`POST` `/api/products/:productId/options` Create product options

`POST` `/api/products/options/:optionId/values` Create option values

`POST` `/api/products/:productId/variants` Create product variants

`POST` `/api/products/variants/:variantId/prices` Add a variant price

`POST` `/api/products/:productId/images` Add product images

`POST` `/api/products/variants/:variantId/inventory` Add variant inventory

---

Use `viboo-apis.http` to run the requests from VS Code. Replace its
placeholder IDs with real IDs returned by your APIs.

---

## 8. Important implementation notes and next improvements

The current goal has been to get the basic CRUD and product creation
flow working first. The following improvements should be handled after
the basic flow is stable:

1.  **Input validation:** Validate required fields, enum values, IDs,
    positive quantities, and array structures.
2.  **Error handling:** Return appropriate `400`, `404`, and `409`
    responses instead of returning `500` for every error.
3.  **Transactions:** Product creation with categories, attributes,
    variants, prices, and inventory should be atomic where appropriate.
    If one part fails, avoid leaving a partially created product.
4.  **Duplicate prevention:** Prevent duplicate category assignments,
    product attributes, option values, variant combinations, and SKUs
    where the business rules require uniqueness.
5.  **Option and value retrieval:** Add GET endpoints for product
    options and option values, because the current `createMany`
    endpoints return only a count.
6.  **Variant image API:** Add an endpoint to attach images to a
    specific variant.
7.  **Inventory updates:** Use controlled stock adjustment and inventory
    movement records rather than freely overwriting stock.
8.  **Price history and active prices:** Apply the schema's effective
    date and status fields consistently when selecting the current
    price.
9.  **Dynamic filters:** Add numeric ranges, price ranges, multi-select
    behavior, and filter metadata endpoints.
10. **Discount application:** Implement discount eligibility, dates,
    usage limits, and product/category scope.
11. **Orders and checkout:** Add cart, order, payment, and order-item
    models before connecting `DiscountUsage.orderId` to an Order
    relation.
12. **Security:** Add authentication, authorization, admin permissions,
    rate limiting, and safe request handling before production
    deployment.

### Product creation checklist

- [ ] Brand exists
- [ ] Category exists
- [ ] Category attributes are assigned
- [ ] SELECT attribute values exist
- [ ] Warehouse exists (if stock is tracked)
- [ ] Product created
- [ ] Product attributes assigned
- [ ] Product options created (if variants are needed)
- [ ] Option values created
- [ ] Variants created with unique SKUs
- [ ] Prices added to variants
- [ ] Product images added
- [ ] Inventory added for each variant and warehouse

---

## 9. Project structure

The current simple project structure:

```text
Viboo/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── brand.controller.js
│   │   ├── category.controller.js
│   │   ├── attribute.controller.js
│   │   ├── categoryAttribute.controller.js
│   │   ├── warehouse.controller.js
│   │   └── product.controller.js
│   ├── routes/
│   │   ├── brand.routes.js
│   │   ├── category.routes.js
│   │   ├── attribute.routes.js
│   │   ├── categoryAttribute.routes.js
│   │   ├── warehouse.routes.js
│   │   └── product.routes.js
│   ├── generated/
│   │   └── prisma/
│   ├── app.js
│   └── server.js
├── .env
├── prisma7.config.ts
├── package.json
└── viboo-apis.http
```

Generated Prisma client files should generally not be edited manually.

---

## 10. Source of truth

If this README and the code ever differ, use these files as the source
of truth:

1.  `prisma/schema.prisma` --- model fields, relation names, enums,
    indexes, and constraints.
2.  `src/controllers/` --- actual request handling and Prisma
    operations.
3.  `src/routes/` --- registered HTTP methods and paths.
4.  `viboo-apis.http` --- runnable API request examples.

Keep this README updated whenever the schema or API flow changes.
